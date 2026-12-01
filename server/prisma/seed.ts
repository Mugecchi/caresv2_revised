import "dotenv/config";
import bcrypt from "bcryptjs";
import {
  disconnectDatabase,
  getDatabaseDialect,
  getPrismaClient
} from "../src/core/database/prisma.js";

/**
 * CARES v2.0 Idempotent Development & Staging Seed Script.
 *
 * Strictly refuses execution in production environments.
 *
 * Seeded local credentials (development/staging ONLY):
 * - admin       / Admin@123456 (role: "admin", $2b$12 hash)
 * - superadmin  / Admin@123456 (role: "Admin" legacy casing, $2b$12 hash)
 * - staff       / Staff@123456 (role: "Staff" legacy casing, legacy PHP $2y$10 hash, empty middlename)
 * - encoder     / Staff@123456 (role: "staff", $2b$12 hash)
 */

if (process.env.NODE_ENV === "production") {
  console.error("FATAL: Refusing to execute prisma/seed.ts when NODE_ENV=production.");
  process.exit(1);
}

function daysAgo(days: number, hoursOffset = 0): Date {
  const ms = (days * 24 + hoursOffset) * 60 * 60 * 1000;
  return new Date(Date.now() - ms);
}

async function hashLegacyPhpBcrypt(plainPassword: string): Promise<string> {
  const standardHash = await bcrypt.hash(plainPassword, 10);
  return standardHash.startsWith("$2b$") || standardHash.startsWith("$2a$")
    ? `$2y$${standardHash.slice(4)}`
    : standardHash;
}

async function main(): Promise<void> {
  const dialect = getDatabaseDialect();
  const prisma = getPrismaClient();

  try {
    console.log(`Seeding CARES development/staging database (${dialect})...`);

    // 1. Seed Users (idempotent via unique username)
    const adminPasswordHash = await bcrypt.hash("Admin@123456", 12);
    const staffPasswordHash = await bcrypt.hash("Staff@123456", 12);
    const legacyStaffPhpHash = await hashLegacyPhpBcrypt("Staff@123456");

    const adminUser = await prisma.users.upsert({
      where: { username: "admin" },
      update: {},
      create: {
        username: "admin",
        password: adminPasswordHash,
        role: "admin",
        user_firstname: "Maria",
        user_middlename: "Santos",
        user_lastname: "Dela Cruz",
        user_office: "Office of the Sangguniang Panlungsod Secretary",
        user_email: "admin@cares.local",
        user_image: null
      }
    });

    const superAdminUser = await prisma.users.upsert({
      where: { username: "superadmin" },
      update: {},
      create: {
        username: "superadmin",
        password: adminPasswordHash,
        role: "Admin",
        user_firstname: "Carlos",
        user_middlename: "Reyes",
        user_lastname: "Navarro",
        user_office: "Legislative Information Systems Unit",
        user_email: "superadmin@cares.local",
        user_image: null
      }
    });

    const staffUser = await prisma.users.upsert({
      where: { username: "staff" },
      update: {},
      create: {
        username: "staff",
        password: legacyStaffPhpHash,
        role: "Staff",
        user_firstname: "Jose",
        user_middlename: "",
        user_lastname: "Rizalino",
        user_office: "Records and Archives Division",
        user_email: "staff@cares.local",
        user_image: null
      }
    });

    await prisma.users.upsert({
      where: { username: "encoder" },
      update: {},
      create: {
        username: "encoder",
        password: staffPasswordHash,
        role: "staff",
        user_firstname: "Liza",
        user_middlename: "Gomez",
        user_lastname: "Aquino",
        user_office: "Legislative Research Desk",
        user_email: "encoder@cares.local",
        user_image: null
      }
    });

    // 2. Seed Sponsors (active, inactive, and legacy nullable is_active)
    const sponsorFixtures: ReadonlyArray<{
      sponsor_name: string;
      is_active: boolean | null;
      title: string | null;
    }> = [
      {
        sponsor_name: "Hon. Elena M. Villanueva",
        is_active: true,
        title: "Chairperson, Committee on Finance and Appropriations"
      },
      {
        sponsor_name: "Hon. Roberto C. Mendoza",
        is_active: true,
        title: "Chairperson, Committee on Environment and Natural Resources"
      },
      {
        sponsor_name: "Hon. Patricia L. Soriano",
        is_active: true,
        title: "Chairperson, Committee on Health and Social Welfare"
      },
      {
        sponsor_name: "Hon. Daniel R. Bautista",
        is_active: true,
        title: "Chairperson, Committee on Infrastructure and Public Works"
      },
      {
        sponsor_name: "Hon. Victoriano G. Reyes",
        is_active: false,
        title: "Former Chairperson, Committee on Peace and Order"
      },
      {
        sponsor_name: "Committee on Education and Culture",
        is_active: null,
        title: null
      }
    ];

    for (const fixture of sponsorFixtures) {
      const existing = await prisma.sponsor.findFirst({
        where: { sponsor_name: fixture.sponsor_name }
      });
      if (!existing) {
        await prisma.sponsor.create({ data: fixture });
      }
    }

    // 3. Seed Ordinances (8 active + 2 soft-deleted, covering PCR-03, PCR-04, PCR-05, PCR-11)
    const ordinanceFixtures: ReadonlyArray<{
      number: string;
      title: string;
      date_issued: string;
      date_effectivity: string | null;
      details: string;
      status: string;
      related_ordinances: string | null;
      file_path: string | null;
      document_type: string;
      is_deleted: boolean;
      sponsor: string | null;
      download_count: number | null;
    }> = [
      {
        number: "ORD-2025-001",
        title: "An Ordinance Establishing the Digital Public Records Transparency and Open Legislative Portal",
        date_issued: "2025-02-14",
        date_effectivity: "2025-03-01",
        details:
          "Mandates timely digital publication of all enacted municipal ordinances, resolutions, and supporting committee documentation reports for public inspection.",
        status: "Implemented",
        related_ordinances: "ORD-2024-018, RES-2024-007",
        file_path: "ordinances/seed-ord-2025-001.pdf",
        document_type: "Ordinance",
        is_deleted: false,
        sponsor: "Hon. Elena M. Villanueva",
        download_count: 142
      },
      {
        number: "ORD-2024-018",
        title: "An Ordinance Enacting the Comprehensive Urban Solid Waste Reduction and Composting Program",
        date_issued: "2024-09-20",
        date_effectivity: "2024-10-15",
        details:
          "Establishes barangay-level material recovery facilities, single-use plastic reduction targets, and quarterly environmental compliance monitoring.",
        status: "Approved",
        related_ordinances: "ORD-2022-045",
        file_path: "ordinances/seed-ord-2024-018.pdf",
        document_type: "Ordinance",
        is_deleted: false,
        sponsor: "Hon. Roberto C. Mendoza",
        download_count: null // Deliberately NULL to verify PCR-04 COALESCE(download_count, 0) + 1
      },
      {
        number: "RES-2024-007",
        title: "A Resolution Adopting the Annual Maternal and Community Health Center Modernization Plan",
        date_issued: "2024-06-15",
        date_effectivity: "2024-06-15",
        details:
          "Approves procurement priorities and service quality benchmarks for rural health units and maternal clinics across all districts.",
        status: "Approved",
        related_ordinances: "ORD-2025-001",
        file_path: "ordinances/seed-res-2024-007.pdf",
        document_type: "Resolution",
        is_deleted: false,
        sponsor: "Hon. Patricia L. Soriano",
        download_count: 68
      },
      {
        number: "ORD-2022-045",
        title: "An Ordinance Regulating Watershed Protection Zones and Riparian Buffer Corridors",
        date_issued: "May 12, 2022", // Legacy prose string date (PCR-03)
        date_effectivity: "June 1, 2022",
        details:
          "Defines protected buffer zones along primary waterways, prohibits unauthorized quarrying, and authorizes joint reforestation grants.",
        status: "Amended",
        related_ordinances: "ORD-2024-018",
        file_path: "uploads/seed-ord-2022-045.pdf", // Legacy uploads/ prefix (PCR-11)
        document_type: "Ordinance",
        is_deleted: false,
        sponsor: "Hon. Roberto C. Mendoza",
        download_count: 95
      },
      {
        number: "ORD-2023-011",
        title: "An Ordinance Authorizing the Municipal Bridge Rehabilitation and Flood Drainage Code",
        date_issued: "2023-11-08",
        date_effectivity: "2023-12-01",
        details:
          "Sets engineering drainage standards for new subdivisions, road widening clearances, and annual pre-monsoon culvert inspection schedules.",
        status: "Implemented",
        related_ordinances: null,
        file_path: "ordinances/seed-ord-2023-011.pdf",
        document_type: "Ordinance",
        is_deleted: false,
        sponsor: "Hon. Daniel R. Bautista",
        download_count: 214
      },
      {
        number: "RES-2023-032",
        title: "A Resolution Requesting Regional Technical Assistance for Traffic Signal Synchronization",
        date_issued: "08/22/2023", // Legacy slash string date (PCR-03)
        date_effectivity: "09/01/2023",
        details:
          "Requests traffic engineering study and adaptive signal timing recommendations along the central commercial corridor.",
        status: "Under Review",
        related_ordinances: null,
        file_path: null,
        document_type: "Resolution",
        is_deleted: false,
        sponsor: "Office of the Vice Mayor (Legacy)", // Loose custom sponsor not in sponsor table (PCR-05)
        download_count: 19
      },
      {
        number: "ORD-2021-009",
        title: "An Ordinance Institutionalizing the Municipal Scholarship and Digital Library Endowment",
        date_issued: "2021-04-10",
        date_effectivity: "2021-05-01",
        details:
          "Provides merit and needs-based tuition stipends for qualified tertiary students and funds community reading centers.",
        status: "Implemented",
        related_ordinances: null,
        file_path: "ordinances/seed-ord-2021-009.pdf",
        document_type: "Ordinance",
        is_deleted: false,
        sponsor: "Committee on Education and Culture",
        download_count: 53
      },
      {
        number: "RES-2025-004",
        title: "A Resolution Approving the First Quarter Supplemental Budget Alignment for Public Safety",
        date_issued: "2025-01-20",
        date_effectivity: "2025-01-25",
        details:
          "Allocates reserve funding for emergency communications equipment and barangay disaster response training.",
        status: "Approved",
        related_ordinances: "ORD-2025-001",
        file_path: "ordinances/seed-res-2025-004.pdf",
        document_type: "Resolution",
        is_deleted: false,
        sponsor: "Hon. Elena M. Villanueva",
        download_count: 0
      },
      {
        number: "ORD-2020-077",
        title: "An Ordinance Establishing Temporary Market Curfew Hours During Emergency Preparedness Drills",
        date_issued: "2020-07-19",
        date_effectivity: "2020-07-20",
        details:
          "Superseded emergency ordinance soft-deleted from public directory while remaining recoverable in backoffice trash.",
        status: "Archived",
        related_ordinances: null,
        file_path: "ordinances/seed-ord-2020-077.pdf",
        document_type: "Ordinance",
        is_deleted: true,
        sponsor: "Hon. Victoriano G. Reyes",
        download_count: 12
      },
      {
        number: "RES-2021-015",
        title: "A Resolution Creating an Ad-Hoc Feasibility Committee for Old Depot Relocation",
        date_issued: "March 3, 2021",
        date_effectivity: null,
        details: "Soft-deleted draft resolution retained for administrative audit continuity.",
        status: "Under Review",
        related_ordinances: null,
        file_path: null,
        document_type: "Resolution",
        is_deleted: true,
        sponsor: "Hon. Patricia L. Soriano",
        download_count: null
      }
    ];

    const ordinancesByNumber = new Map<string, number>();

    for (const fixture of ordinanceFixtures) {
      const existing = await prisma.ordinances.findFirst({
        where: { number: fixture.number }
      });

      if (existing) {
        ordinancesByNumber.set(fixture.number, existing.id);
      } else {
        const created = await prisma.ordinances.create({ data: fixture });
        ordinancesByNumber.set(fixture.number, created.id);
      }
    }

    const ord2025Id = ordinancesByNumber.get("ORD-2025-001") ?? null;
    const ord2024Id = ordinancesByNumber.get("ORD-2024-018") ?? null;
    const ord2023Id = ordinancesByNumber.get("ORD-2023-011") ?? null;
    const ord2022Id = ordinancesByNumber.get("ORD-2022-045") ?? null;
    const deletedOrdId = ordinancesByNumber.get("ORD-2020-077") ?? null;

    // 4. Seed Documentation Reports (4 on active ordinances + 1 on soft-deleted ordinance)
    const reportFixtures: ReadonlyArray<{
      ordinance_id: number | null;
      related_documents: string;
      filepath: string;
    }> = [
      {
        ordinance_id: ord2025Id,
        related_documents: "Public Hearing Attendance Sheet & Summary Minutes",
        filepath: "documentation_reports/seed-report-ord-2025-001-minutes.pdf"
      },
      {
        ordinance_id: ord2025Id,
        related_documents: "Committee on Finance Fiscal Impact Certification",
        filepath: "documentation_reports/seed-report-ord-2025-001-fiscal.pdf"
      },
      {
        ordinance_id: ord2024Id,
        related_documents: "Environmental Baseline Survey and Barangay Consultation Report",
        filepath: "documentation_reports/seed-report-ord-2024-018-survey.pdf"
      },
      {
        ordinance_id: ord2023Id,
        related_documents: "Municipal Engineer Hydrologic Drainage Assessment",
        filepath: "documentation_reports/seed-report-ord-2023-011-hydro.pdf"
      },
      {
        ordinance_id: deletedOrdId,
        related_documents: "Superseded Emergency Drill Review Memo",
        filepath: "documentation_reports/seed-report-ord-2020-077-memo.pdf"
      }
    ];

    for (const fixture of reportFixtures) {
      if (fixture.ordinance_id === null) {
        continue;
      }

      const existing = await prisma.documentation_reports.findFirst({
        where: {
          ordinance_id: fixture.ordinance_id,
          filepath: fixture.filepath
        }
      });

      if (!existing) {
        await prisma.documentation_reports.create({ data: fixture });
      }
    }

    // 5. Seed Viewers (18 records spanning 1d to 120d for dashboard trends; idempotent when table already populated)
    const existingViewerCount = await prisma.viewers.count();
    if (existingViewerCount === 0) {
      await prisma.viewers.createMany({
        data: [
          { ip_address: "203.0.113.10", user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0", timestamp: daysAgo(1, 2) },
          { ip_address: "203.0.113.11", user_agent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) Safari/605.1", timestamp: daysAgo(1, 6) },
          { ip_address: "2001:db8:85a3::8a2e:370:7334", user_agent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile Safari", timestamp: daysAgo(1, 14) },
          { ip_address: "203.0.113.12", user_agent: "Mozilla/5.0 (X11; Linux x86_64) Firefox/132.0", timestamp: daysAgo(2, 3) },
          { ip_address: "203.0.113.13", user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edg/131.0", timestamp: daysAgo(2, 11) },
          { ip_address: "198.51.100.24", user_agent: "Mozilla/5.0 (Android 14; Mobile) Chrome/131.0", timestamp: daysAgo(3, 5) },
          { ip_address: "198.51.100.25", user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0", timestamp: daysAgo(4, 8) },
          { ip_address: "198.51.100.26", user_agent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) Firefox/131.0", timestamp: daysAgo(6, 4) },
          { ip_address: "192.0.2.41", user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0", timestamp: daysAgo(10, 2) },
          { ip_address: "192.0.2.42", user_agent: "Mozilla/5.0 (iPad; CPU OS 17_6) Safari/605.1", timestamp: daysAgo(12, 9) },
          { ip_address: "192.0.2.43", user_agent: "Mozilla/5.0 (X11; Ubuntu; Linux x86_64) Chrome/129.0", timestamp: daysAgo(18, 1) },
          { ip_address: "2001:db8::1", user_agent: "Mozilla/5.0 (Android 14; Mobile) Firefox/130.0", timestamp: daysAgo(22, 7) },
          { ip_address: "198.51.100.88", user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edg/129.0", timestamp: daysAgo(25, 3) },
          { ip_address: "203.0.113.90", user_agent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4) Chrome/129.0", timestamp: daysAgo(28, 12) },
          { ip_address: "203.0.113.91", user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/128.0", timestamp: daysAgo(45, 5) },
          { ip_address: "192.0.2.99", user_agent: "Mozilla/5.0 (X11; Linux x86_64) Firefox/128.0", timestamp: daysAgo(60, 4) },
          { ip_address: "198.51.100.120", user_agent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5) Mobile Safari", timestamp: daysAgo(75, 6) },
          { ip_address: "203.0.113.150", user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/127.0", timestamp: daysAgo(120, 2) }
        ]
      });
    }

    // 6. Seed Audit Logs (active, soft-archived, detached actor, legacy NULL timestamp)
    const auditLogFixtures: ReadonlyArray<{
      user_id: number | null;
      ordinance_id: number | null;
      action: string;
      timestamp: Date | null;
      deleted_at: Date | null;
    }> = [
      {
        user_id: adminUser.id,
        ordinance_id: ord2025Id,
        action: "Created Ordinance ORD-2025-001 (Digital Public Records Transparency Portal)",
        timestamp: daysAgo(1, 1),
        deleted_at: null
      },
      {
        user_id: staffUser.id,
        ordinance_id: ord2025Id,
        action: "Uploaded documentation report: Public Hearing Attendance Sheet & Summary Minutes",
        timestamp: daysAgo(1, 3),
        deleted_at: null
      },
      {
        user_id: adminUser.id,
        ordinance_id: ord2024Id,
        action: "Updated Ordinance ORD-2024-018 status to Approved",
        timestamp: daysAgo(2, 4),
        deleted_at: null
      },
      {
        user_id: staffUser.id,
        ordinance_id: ord2024Id,
        action: "Uploaded documentation report: Environmental Baseline Survey and Barangay Consultation Report",
        timestamp: daysAgo(3, 2),
        deleted_at: null
      },
      {
        user_id: superAdminUser.id,
        ordinance_id: ord2023Id,
        action: "Updated Ordinance ORD-2023-011 implementation notes",
        timestamp: daysAgo(5, 6),
        deleted_at: null
      },
      {
        user_id: adminUser.id,
        ordinance_id: deletedOrdId,
        action: "Soft-deleted Ordinance ORD-2020-077 (moved to Trash)",
        timestamp: daysAgo(8, 2),
        deleted_at: null
      },
      {
        user_id: adminUser.id,
        ordinance_id: null,
        action: "Added active legislative sponsor Hon. Elena M. Villanueva",
        timestamp: daysAgo(10, 5),
        deleted_at: null
      },
      {
        user_id: adminUser.id,
        ordinance_id: ord2022Id,
        action: "Archived legacy verification entry for ORD-2022-045",
        timestamp: daysAgo(14, 1),
        deleted_at: daysAgo(4, 0) // Soft-archived audit log
      },
      {
        user_id: null, // Detached actor (PCR-06: System / Deleted User)
        ordinance_id: ord2022Id,
        action: "Imported historical legislative record ORD-2022-045 from legacy archive",
        timestamp: daysAgo(20, 3),
        deleted_at: null
      },
      {
        user_id: staffUser.id,
        ordinance_id: ord2023Id,
        action: "Legacy migration verification record with unknown timestamp",
        timestamp: null, // Legacy NULL timestamp (PCR-07)
        deleted_at: null
      }
    ];

    for (const fixture of auditLogFixtures) {
      const existing = await prisma.records_logs.findFirst({
        where: {
          ordinance_id: fixture.ordinance_id,
          action: fixture.action
        }
      });

      if (!existing) {
        await prisma.records_logs.create({ data: fixture });
      }
    }

    console.log(`CARES development/staging seed completed cleanly (${dialect}).`);
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error: unknown) => {
  console.error("Failed to seed database:", error);
  process.exit(1);
});
