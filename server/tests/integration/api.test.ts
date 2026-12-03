import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { disconnectDatabase, getPrismaClient } from "../../src/core/database/index.js";

const VALID_PDF = Buffer.from("%PDF-1.4\n1 0 obj <<>> endobj\n%%EOF\n");
const FAKE_EXE_PDF = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);

describe("CARES Full-Stack REST API Integration Tests (Real PostgreSQL Dev DB)", () => {
  const db = getPrismaClient();
  let uploadsDir: string;
  let app: ReturnType<typeof createApp>;

  const createdOrdinanceIds: number[] = [];
  const createdSponsorIds: number[] = [];
  const createdUserIds: number[] = [];

  beforeAll(async () => {
    uploadsDir = await fs.mkdtemp(path.join(os.tmpdir(), "cares-api-uploads-"));
    await fs.mkdir(path.join(uploadsDir, "ordinances"), { recursive: true });
    await fs.mkdir(path.join(uploadsDir, "documentation_reports"), { recursive: true });
    await fs.mkdir(path.join(uploadsDir, "avatars"), { recursive: true });

    // Seed matching PDF files in our isolated temp uploadsDir for seeded records
    const rows = await db.ordinances.findMany({ select: { file_path: true } });
    const repRows = await db.documentation_reports.findMany({ select: { filepath: true } });
    for (const raw of [
      ...rows.map((r) => r.file_path),
      ...repRows.map((r) => r.filepath)
    ]) {
      if (!raw) continue;
      const rel = raw.replace(/^\/?uploads\//i, "");
      const dest = path.join(uploadsDir, rel);
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, VALID_PDF);
    }

    app = createApp({
      db,
      uploadsDir,
      clientUrl: "http://localhost:5174",
      disableRateLimiting: true
    });
  });

  afterAll(async () => {
    for (const ordId of createdOrdinanceIds) {
      await db.records_logs.updateMany({
        where: { ordinance_id: ordId },
        data: { ordinance_id: null }
      });
      await db.documentation_reports.findMany({ where: { ordinance_id: ordId } }).then(async (reps) => {
        for (const rep of reps) {
          await db.documentation_reports.delete({ where: { id: rep.id } });
        }
      });
      await db.$executeRaw`DELETE FROM ordinances WHERE id = ${ordId}`;
    }
    for (const spId of createdSponsorIds) {
      await db.sponsor.delete({ where: { sponsor_id: spId } }).catch(() => undefined);
    }
    for (const uId of createdUserIds) {
      await db.records_logs.updateMany({
        where: { user_id: uId },
        data: { user_id: null }
      });
      await db.users.delete({ where: { id: uId } }).catch(() => undefined);
    }
    await fs.rm(uploadsDir, { recursive: true, force: true });
    await disconnectDatabase();
  });

  it("GET /api/v1/health verifies live database connectivity", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe("connected");
  });

  it("Public Portal lists only active ordinances, isolates soft-deleted rows, and resolves facets", async () => {
    const listRes = await request(app).get("/api/v1/public/ordinances");
    expect(listRes.status).toBe(200);
    expect(listRes.body.success).toBe(true);
    expect(listRes.body.data.length).toBeGreaterThan(0);

    const facetsRes = await request(app).get("/api/v1/public/ordinances/filters");
    expect(facetsRes.status).toBe(200);
    expect(Array.isArray(facetsRes.body.data.statuses)).toBe(true);
    expect(Array.isArray(facetsRes.body.data.years)).toBe(true);

    // Find a soft-deleted seeded ordinance and verify complete public isolation (404)
    const deletedOrd = await db.ordinances.findFirst({
      where: { is_deleted: true },
      include: { documentation_reports: true }
    });
    expect(deletedOrd).not.toBeNull();

    const detail404 = await request(app).get(`/api/v1/public/ordinances/${deletedOrd!.id}`);
    expect(detail404.status).toBe(404);

    const download404 = await request(app).get(
      `/api/v1/public/ordinances/${deletedOrd!.id}/download`
    );
    expect(download404.status).toBe(404);

    if (deletedOrd!.documentation_reports[0]) {
      const report404 = await request(app).get(
        `/api/v1/public/documentation-reports/${deletedOrd!.documentation_reports[0].id}/download`
      );
      expect(report404.status).toBe(404);
    }
  });

  it("increments NULL download_count atomically (NULL -> 1 -> 2) and skips increment on ?inline=1 (PCR-04)", async () => {
    const ord = await db.ordinances.create({
      data: {
        title: "Test Null Download Count Ordinance",
        number: `TEST-DL-${Date.now()}`,
        document_type: "Ordinance",
        status: "Active",
        file_path: "uploads/test-dl.pdf",
        is_deleted: false,
        download_count: null
      }
    });
    createdOrdinanceIds.push(ord.id);
    await fs.writeFile(path.join(uploadsDir, "test-dl.pdf"), VALID_PDF);

    // Inline preview must NOT increment
    const inlineRes = await request(app).get(
      `/api/v1/public/ordinances/${ord.id}/download?inline=1`
    );
    expect(inlineRes.status).toBe(200);
    expect(inlineRes.headers["x-content-type-options"]).toBe("nosniff");
    expect(inlineRes.headers["content-disposition"]).toContain("inline");
    const afterInline = await db.ordinances.findUnique({ where: { id: ord.id } });
    expect(afterInline?.download_count).toBeNull();

    // First download: NULL -> 1
    const dl1 = await request(app).get(`/api/v1/public/ordinances/${ord.id}/download`);
    expect(dl1.status).toBe(200);
    expect(dl1.headers["content-disposition"]).toContain("attachment");
    const after1 = await db.ordinances.findUnique({ where: { id: ord.id } });
    expect(after1?.download_count).toBe(1);

    // Second download: 1 -> 2
    const dl2 = await request(app).get(`/api/v1/public/ordinances/${ord.id}/download`);
    expect(dl2.status).toBe(200);
    const after2 = await db.ordinances.findUnique({ where: { id: ord.id } });
    expect(after2?.download_count).toBe(2);
  });

  it("deduplicates public visits within 30 minutes", async () => {
    const uniqueUa = `CARES-Test-UA-${Date.now()}`;
    const first = await request(app)
      .post("/api/v1/public/visits")
      .set("User-Agent", uniqueUa);
    expect(first.status).toBe(200);
    expect(first.body.data.recorded).toBe(true);

    const second = await request(app)
      .post("/api/v1/public/visits")
      .set("User-Agent", uniqueUa);
    expect(second.status).toBe(200);
    expect(second.body.data.recorded).toBe(false);
  });

  it("authenticates both $2b$ Admin and legacy PHP $2y$ Staff accounts and enforces RBAC", async () => {
    // Unauthenticated rejected
    const unauth = await request(app).get("/api/v1/ordinances");
    expect(unauth.status).toBe(401);

    // Login as legacy PHP $2y$ staff ("Staff" mixed-case role)
    const staffAgent = request.agent(app);
    const staffLogin = await staffAgent
      .post("/api/v1/auth/login")
      .send({ username: "staff", password: "Staff@123456" });
    expect(staffLogin.status).toBe(200);
    expect(staffLogin.body.data.role).toBe("staff");
    expect(staffLogin.body.data.password).toBeUndefined();

    // Staff can access analytics dashboard
    const dashRes = await staffAgent.get("/api/v1/analytics/dashboard?range=30d");
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.kpis.activeOrdinances).toBeGreaterThan(0);

    // Staff blocked from Admin-only endpoints (403)
    expect((await staffAgent.get("/api/v1/users")).status).toBe(403);
    expect((await staffAgent.get("/api/v1/audit-logs?includeArchived=true")).status).toBe(403);
    expect((await staffAgent.delete("/api/v1/sponsors/1")).status).toBe(403);

    // Privilege escalation blocked on PATCH /auth/profile (400)
    const privEsc = await staffAgent.patch("/api/v1/auth/profile").send({
      firstName: "Staff",
      middleName: "",
      lastName: "User",
      office: "Records",
      email: "staff@cares.local",
      role: "admin"
    });
    expect(privEsc.status).toBe(400);

    // Login as Admin ($2b$)
    const adminAgent = request.agent(app);
    const adminLogin = await adminAgent
      .post("/api/v1/auth/login")
      .send({ username: "admin", password: "Admin@123456" });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.data.role).toBe("admin");

    // Admin can access users and archived audit logs
    const usersRes = await adminAgent.get("/api/v1/users");
    expect(usersRes.status).toBe(200);
    expect(usersRes.body.data.every((u: Record<string, unknown>) => !("password" in u))).toBe(true);

    const archivedLogsRes = await adminAgent.get("/api/v1/audit-logs?includeArchived=true");
    expect(archivedLogsRes.status).toBe(200);

    // Refresh cookie rotation works
    const refreshRes = await adminAgent.post("/api/v1/auth/refresh");
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.username).toBe("admin");

    // Logout clears cookies
    const logoutRes = await staffAgent.post("/api/v1/auth/logout");
    expect(logoutRes.status).toBe(200);
    expect((await staffAgent.get("/api/v1/auth/me")).status).toBe(401);
  });

  it("handles transactional Ordinance + Report CRUD, magic-byte rejection, CSV export, and safeguarded user deletion", async () => {
    const adminAgent = request.agent(app);
    await adminAgent
      .post("/api/v1/auth/login")
      .send({ username: "admin", password: "Admin@123456" });

    // Reject disguised .exe renamed to .pdf (415)
    const badUpload = await adminAgent
      .post("/api/v1/ordinances")
      .field("title", "Disguised Binary Test")
      .field("number", `BAD-${Date.now()}`)
      .field("documentType", "Ordinance")
      .field("status", "Active")
      .attach("file", FAKE_EXE_PDF, { filename: "evil.pdf", contentType: "application/pdf" });
    expect(badUpload.status).toBe(415);

    // Create valid ordinance with real PDF
    const uniqueNum = `INT-${Date.now()}`;
    const createOrd = await adminAgent
      .post("/api/v1/ordinances")
      .field("title", "Integration Test Municipal Ordinance")
      .field("number", uniqueNum)
      .field("documentType", "Ordinance")
      .field("status", "Active")
      .field("dateIssued", "2026-12-01")
      .attach("file", VALID_PDF, { filename: "ordinance.pdf", contentType: "application/pdf" });
    expect(createOrd.status).toBe(201);
    const ordId: number = createOrd.body.data.id;
    createdOrdinanceIds.push(ordId);
    expect(createOrd.body.data.hasFile).toBe(true);

    // Verify audit log written with explicit non-null timestamp
    const createdLog = await db.records_logs.findFirst({
      where: { ordinance_id: ordId },
      orderBy: { id: "desc" }
    });
    expect(createdLog).not.toBeNull();
    expect(createdLog?.timestamp).not.toBeNull();

    // Upload & delete documentation report
    const repRes = await adminAgent
      .post(`/api/v1/ordinances/${ordId}/documentation-reports`)
      .field("relatedDocuments", "Committee Hearing Report")
      .attach("file", VALID_PDF, { filename: "report.pdf", contentType: "application/pdf" });
    expect(repRes.status).toBe(201);
    const repId: number = repRes.body.data.id;

    const delRep = await adminAgent.delete(`/api/v1/documentation-reports/${repId}`);
    expect(delRep.status).toBe(200);

    // Soft-delete & restore ordinance
    const softDel = await adminAgent.delete(`/api/v1/ordinances/${ordId}`);
    expect(softDel.status).toBe(200);
    expect(softDel.body.data.isDeleted).toBe(true);

    const restoreOrd = await adminAgent.post(`/api/v1/ordinances/${ordId}/restore`);
    expect(restoreOrd.status).toBe(200);
    expect(restoreOrd.body.data.isDeleted).toBe(false);

    // Sponsor create -> toggle -> delete
    const spCreate = await adminAgent.post("/api/v1/sponsors").send({
      sponsorName: `Hon. Integration Sponsor ${Date.now()}`,
      title: "City Councilor",
      isActive: true
    });
    expect(spCreate.status).toBe(201);
    const spId: number = spCreate.body.data.sponsorId;
    createdSponsorIds.push(spId);

    const spToggle = await adminAgent
      .patch(`/api/v1/sponsors/${spId}/status`)
      .send({ isActive: false });
    expect(spToggle.status).toBe(200);
    expect(spToggle.body.data.isActive).toBe(false);

    const spDel = await adminAgent.delete(`/api/v1/sponsors/${spId}`);
    expect(spDel.status).toBe(200);

    // CSV export works with proper headers
    const csvRes = await adminAgent.get("/api/v1/audit-logs/export");
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers["content-type"]).toContain("text/csv");
    expect(csvRes.headers["x-content-type-options"]).toBe("nosniff");
    expect(csvRes.text).toContain("ID,Timestamp,Actor Username");

    // Safeguarded user deletion: self-delete blocked (400), deleting temp user detaches records_logs.user_id = NULL (PCR-06)
    const meRes = await adminAgent.get("/api/v1/auth/me");
    const adminId: number = meRes.body.data.id;
    const selfDel = await adminAgent.delete(`/api/v1/users/${adminId}`);
    expect(selfDel.status).toBe(400);

    const tempUsername = `temp_staff_${Date.now()}`;
    const createUser = await adminAgent.post("/api/v1/users").send({
      username: tempUsername,
      password: "TempUser123",
      role: "staff",
      firstName: "Temp",
      lastName: "Staff",
      office: "Testing",
      email: `${tempUsername}@cares.local`
    });
    expect(createUser.status).toBe(201);
    const tempUserId: number = createUser.body.data.id;
    createdUserIds.push(tempUserId);

    // Attach an audit log row to tempUser to verify NoAction FK detachment
    const attachedLog = await db.records_logs.create({
      data: {
        user_id: tempUserId,
        ordinance_id: ordId,
        action: "Temp staff activity",
        timestamp: new Date()
      }
    });

    const delUser = await adminAgent.delete(`/api/v1/users/${tempUserId}`);
    expect(delUser.status).toBe(200);

    const detachedLog = await db.records_logs.findUnique({ where: { id: attachedLog.id } });
    expect(detachedLog).not.toBeNull();
    expect(detachedLog?.user_id).toBeNull();
  });

  it("formats EO/OO document numbers and enforces uniqueness per document type except Memos", async () => {
    const adminAgent = request.agent(app);
    await adminAgent
      .post("/api/v1/auth/login")
      .send({ username: "admin", password: "Admin@123456" });

    const uniqueSuffix = String(Date.now()).slice(-4);
    const rawNum = `2099-${uniqueSuffix}`;

    // 1. Executive Order auto-formats to "EO no. <number>"
    const eo1 = await adminAgent
      .post("/api/v1/ordinances")
      .field("title", "Test Executive Order One")
      .field("number", rawNum)
      .field("documentType", "Executive Order")
      .field("status", "Approved");
    expect(eo1.status).toBe(201);
    expect(eo1.body.data.number).toBe(`EO no. ${rawNum}`);
    createdOrdinanceIds.push(eo1.body.data.id as number);

    // 2. Duplicate Executive Order (same number with or without prefix) is rejected with 409
    const eoDup = await adminAgent
      .post("/api/v1/ordinances")
      .field("title", "Duplicate Executive Order")
      .field("number", `EO no. ${rawNum}`)
      .field("documentType", "Executive Order")
      .field("status", "Approved");
    expect(eoDup.status).toBe(409);
    expect(eoDup.body.errors?.number?.[0]).toContain(`EO no. ${rawNum}`);

    // 3. Same core number under Office Order auto-formats to "OO no. <number>" and is ALLOWED
    const oo1 = await adminAgent
      .post("/api/v1/ordinances")
      .field("title", "Test Office Order One")
      .field("number", rawNum)
      .field("documentType", "Office Order")
      .field("status", "Approved");
    expect(oo1.status).toBe(201);
    expect(oo1.body.data.number).toBe(`OO no. ${rawNum}`);
    createdOrdinanceIds.push(oo1.body.data.id as number);

    // 4. Duplicate Office Order is rejected with 409
    const ooDup = await adminAgent
      .post("/api/v1/ordinances")
      .field("title", "Duplicate Office Order")
      .field("number", rawNum)
      .field("documentType", "Office Order")
      .field("status", "Approved");
    expect(ooDup.status).toBe(409);

    // 5. Memo allows just the year AND allows duplicate numbers
    const memo1 = await adminAgent
      .post("/api/v1/ordinances")
      .field("title", "Test Memo First")
      .field("number", "2099")
      .field("documentType", "Memo")
      .field("status", "Approved");
    expect(memo1.status).toBe(201);
    expect(memo1.body.data.number).toBe("2099");
    createdOrdinanceIds.push(memo1.body.data.id as number);

    const memo2 = await adminAgent
      .post("/api/v1/ordinances")
      .field("title", "Test Memo Second Same Year")
      .field("number", "2099")
      .field("documentType", "Memo")
      .field("status", "Approved");
    expect(memo2.status).toBe(201);
    expect(memo2.body.data.number).toBe("2099");
    createdOrdinanceIds.push(memo2.body.data.id as number);
  });

  it("sorts records by date_issued by default (newest first, undated last) across ISO and legacy formats", async () => {
    const tag = `SORTTEST_${Date.now()}`;

    // Insert in reverse chronological order so DB id order contradicts date_issued order
    const newestRec = await db.ordinances.create({
      data: {
        title: `${tag} Newest ISO`,
        number: `ST-${Date.now()}-1`,
        document_type: "Resolution",
        status: "Approved",
        date_issued: "2098-11-20",
        is_deleted: false
      }
    });
    const middleLegacyRec = await db.ordinances.create({
      data: {
        title: `${tag} Middle Legacy`,
        number: `ST-${Date.now()}-2`,
        document_type: "Resolution",
        status: "Approved",
        date_issued: "March 5, 2097",
        is_deleted: false
      }
    });
    const oldestHigherIdRec = await db.ordinances.create({
      data: {
        title: `${tag} Oldest Higher ID`,
        number: `ST-${Date.now()}-3`,
        document_type: "Resolution",
        status: "Approved",
        date_issued: "2095-01-10",
        is_deleted: false
      }
    });
    const undatedHighestIdRec = await db.ordinances.create({
      data: {
        title: `${tag} Undated`,
        number: `ST-${Date.now()}-4`,
        document_type: "Resolution",
        status: "Approved",
        date_issued: null,
        is_deleted: false
      }
    });

    createdOrdinanceIds.push(
      newestRec.id,
      middleLegacyRec.id,
      oldestHigherIdRec.id,
      undatedHighestIdRec.id
    );

    const defaultRes = await request(app)
      .get("/api/v1/public/ordinances")
      .query({ search: tag, limit: 10 });
    expect(defaultRes.status).toBe(200);
    const defaultIds = (defaultRes.body.data as Array<{ id: number }>).map((r) => r.id);
    expect(defaultIds).toEqual([
      newestRec.id,
      middleLegacyRec.id,
      oldestHigherIdRec.id,
      undatedHighestIdRec.id
    ]);

    const oldestRes = await request(app)
      .get("/api/v1/public/ordinances")
      .query({ search: tag, sort: "oldest", limit: 10 });
    expect(oldestRes.status).toBe(200);
    const oldestIds = (oldestRes.body.data as Array<{ id: number }>).map((r) => r.id);
    expect(oldestIds).toEqual([
      oldestHigherIdRec.id,
      middleLegacyRec.id,
      newestRec.id,
      undatedHighestIdRec.id
    ]);
  });

  it("enforces strict rate limiting on login when rate limiting is enabled (429)", async () => {
    const rateLimitedApp = createApp({
      db,
      uploadsDir,
      clientUrl: "http://localhost:5174",
      disableRateLimiting: false
    });

    let lastStatus = 0;
    for (let i = 0; i < 11; i += 1) {
      const res = await request(rateLimitedApp)
        .post("/api/v1/auth/login")
        .send({ username: "nonexistent_user", password: "WrongPassword1" });
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });
});
