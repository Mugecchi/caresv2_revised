import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createOrdinanceBodySchema,
  formatDocumentNumber,
  getDocumentNumberDuplicateKeys,
  isMemoDocumentType,
  normalizeUserRole,
  passwordPolicySchema,
  updateOrdinanceBodySchema,
  updateProfileRequestSchema
} from "@repo/shared";
import { buildCsvDocument, escapeCsvCell } from "../../src/core/utils/csv.js";
import {
  extractYearFromDateString,
  parseLegacyDateToTimestamp
} from "../../src/core/utils/date-helpers.js";
import {
  normalizeLegacyRelativePath,
  resolveStoredFilePath,
  verifyMagicBytesForExtension
} from "../../src/core/utils/file-security.js";
import { hashPassword, verifyPassword } from "../../src/core/utils/password.js";

describe("Core Security & Production-Compatibility Unit Tests", () => {
  describe("Password hashing & legacy PHP $2y$ verification (PCR-03)", () => {
    it("verifies standard Node $2b$ hashes and rejects wrong passwords", async () => {
      const hash = await hashPassword("SecretPass123");
      expect(hash.startsWith("$2b$12$") || hash.startsWith("$2a$12$")).toBe(true);
      await expect(verifyPassword("SecretPass123", hash)).resolves.toBe(true);
      await expect(verifyPassword("WrongPass123", hash)).resolves.toBe(false);
    });

    it("verifies legacy PHP password_hash() $2y$ hashes seamlessly", async () => {
      const nodeHash = await bcrypt.hash("LegacyPhp99", 10);
      const phpHash = `$2y$${nodeHash.slice(4)}`;
      await expect(verifyPassword("LegacyPhp99", phpHash)).resolves.toBe(true);
      await expect(verifyPassword("NotLegacy99", phpHash)).resolves.toBe(false);
    });

    it("rejects empty or non-bcrypt strings safely", async () => {
      await expect(verifyPassword("anything", "plaintext")).resolves.toBe(false);
      await expect(verifyPassword("", "$2b$12$abcdefghijklmnopqrstuv")).resolves.toBe(false);
    });
  });

  describe("Role normalization (PCR-08)", () => {
    it("normalizes mixed-case and legacy production role synonyms", () => {
      expect(normalizeUserRole("Admin")).toBe("admin");
      expect(normalizeUserRole("  ADMINISTRATOR  ")).toBe("admin");
      expect(normalizeUserRole("super_admin")).toBe("admin");
      expect(normalizeUserRole("Staff")).toBe("staff");
      expect(normalizeUserRole("User")).toBe("staff");
      expect(normalizeUserRole("encoder")).toBe("staff");
    });

    it("fails closed on null, blank, or unknown roles", () => {
      expect(normalizeUserRole(null)).toBeNull();
      expect(normalizeUserRole(undefined)).toBeNull();
      expect(normalizeUserRole("")).toBeNull();
      expect(normalizeUserRole("guest")).toBeNull();
    });
  });

  describe("File magic bytes & path traversal defense (SR-06 / PCR-11)", () => {
    let tmpDir: string;

    beforeAll(async () => {
      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "cares-file-sec-"));
      await fs.mkdir(path.join(tmpDir, "ordinances"), { recursive: true });
      await fs.writeFile(
        path.join(tmpDir, "ordinances", "valid.pdf"),
        Buffer.from("%PDF-1.4\n%%EOF\n")
      );
      await fs.writeFile(path.join(tmpDir, "legacy.pdf"), Buffer.from("%PDF-1.4\n%%EOF\n"));
    });

    afterAll(async () => {
      await fs.rm(tmpDir, { recursive: true, force: true });
    });

    it("validates magic bytes and rejects disguised files", () => {
      expect(verifyMagicBytesForExtension(Buffer.from("%PDF-1.7 test"), ".pdf")).toBe(true);
      expect(
        verifyMagicBytesForExtension(Buffer.from([0x4d, 0x5a, 0x90, 0x00]), ".pdf")
      ).toBe(false);
      expect(
        verifyMagicBytesForExtension(
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
          ".png"
        )
      ).toBe(true);
      expect(
        verifyMagicBytesForExtension(Buffer.from([0x50, 0x4b, 0x03, 0x04]), ".docx")
      ).toBe(true);
    });

    it("strips legacy uploads/ prefix and blocks path traversal", () => {
      expect(normalizeLegacyRelativePath("uploads/legacy.pdf")).toBe("legacy.pdf");
      expect(normalizeLegacyRelativePath("/uploads/ordinances/valid.pdf")).toBe(
        "ordinances/valid.pdf"
      );
      expect(() => normalizeLegacyRelativePath("../../etc/passwd")).toThrow();
      expect(() => normalizeLegacyRelativePath("ordinances/a\0b.pdf")).toThrow();
      expect(() => normalizeLegacyRelativePath("C:\\Windows\\win.ini")).toThrow();
    });

    it("resolves valid files and rejects symlink escapes", async () => {
      const resolved = await resolveStoredFilePath(tmpDir, "uploads/legacy.pdf");
      expect(resolved.fileName).toBe("legacy.pdf");
      expect(resolved.mimeType).toBe("application/pdf");

      const outsideFile = path.join(os.tmpdir(), `cares-outside-${Date.now()}.txt`);
      await fs.writeFile(outsideFile, "secret");
      const linkPath = path.join(tmpDir, "ordinances", "escape.pdf");
      await fs.symlink(outsideFile, linkPath);

      await expect(
        resolveStoredFilePath(tmpDir, "ordinances/escape.pdf")
      ).rejects.toThrow(/symlink|escapes/i);

      await fs.rm(outsideFile, { force: true });
    });
  });

  describe("CSV RFC 4180 & formula-injection escaping (SR-10)", () => {
    it("neutralizes leading formula characters and quotes special characters", () => {
      expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
      expect(escapeCsvCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
      expect(escapeCsvCell("-1+1")).toBe("'-1+1");
      expect(escapeCsvCell("@HYPERLINK")).toBe("'@HYPERLINK");
      expect(escapeCsvCell('He said "hello", world')).toBe('"He said ""hello"", world"');
    });

    it("builds a complete RFC 4180 CSV document", () => {
      const csv = buildCsvDocument(["ID", "Action"], [[1, "=EVIL(), test"]]);
      expect(csv).toBe('ID,Action\r\n1,"\'=EVIL(), test"\r\n');
    });
  });

  describe("Legacy date year extraction & strict shared Zod schemas", () => {
    it("extracts 4-digit year from ISO, prose, and slash dates (PCR-09)", () => {
      expect(extractYearFromDateString("2025-02-10")).toBe("2025");
      expect(extractYearFromDateString("May 12, 2023")).toBe("2023");
      expect(extractYearFromDateString("15/03/2024")).toBe("2024");
      expect(extractYearFromDateString(null)).toBeNull();

      expect(parseLegacyDateToTimestamp("2026-10-14")).toBe(Date.UTC(2026, 9, 14));
      expect(parseLegacyDateToTimestamp("October 14, 2026")).toBe(Date.UTC(2026, 9, 14));
      expect(parseLegacyDateToTimestamp("07 October 2026")).toBe(Date.UTC(2026, 9, 7));
      expect(parseLegacyDateToTimestamp("15/03/2024")).toBe(Date.UTC(2024, 2, 15));
      expect(parseLegacyDateToTimestamp("2025")).toBe(Date.UTC(2025, 0, 1));
      expect(parseLegacyDateToTimestamp("Undated")).toBeNull();
      expect(parseLegacyDateToTimestamp(null)).toBeNull();
    });

    it("rejects privilege-escalation keys on strict profile & ordinance schemas", () => {
      const badProfile = updateProfileRequestSchema.safeParse({
        firstName: "Jane",
        lastName: "Doe",
        office: "Records",
        email: "jane@example.gov",
        role: "admin"
      });
      expect(badProfile.success).toBe(false);

      const badOrdinance = updateOrdinanceBodySchema.safeParse({
        title: "Valid Title",
        downloadCount: 9999
      });
      expect(badOrdinance.success).toBe(false);

      expect(passwordPolicySchema.safeParse("short1").success).toBe(false);
      expect(passwordPolicySchema.safeParse("ValidPass123").success).toBe(true);
    });

    it("formats Executive Order and Office Order numbers canonically and exempts Memos", () => {
      expect(formatDocumentNumber("Executive Order", "2026-001")).toBe("EO no. 2026-001");
      expect(formatDocumentNumber("Executive Order", "EO 2026-001")).toBe("EO no. 2026-001");
      expect(formatDocumentNumber("Executive Order", "Executive Order No. 2026-001")).toBe(
        "EO no. 2026-001"
      );
      expect(formatDocumentNumber("Office Order", "2026-001")).toBe("OO no. 2026-001");
      expect(formatDocumentNumber("Office Order", "OO No. 2026-001")).toBe("OO no. 2026-001");
      expect(formatDocumentNumber("Memo", "2026")).toBe("2026");
      expect(formatDocumentNumber("Ordinance", "2026-001")).toBe("2026-001");

      expect(isMemoDocumentType("Memo")).toBe(true);
      expect(isMemoDocumentType("Memorandum")).toBe(true);
      expect(isMemoDocumentType("Executive Order")).toBe(false);

      expect(getDocumentNumberDuplicateKeys("Executive Order", "2026-001")).toEqual(
        expect.arrayContaining(["eo no. 2026-001", "2026-001", "eo 2026-001"])
      );

      const prefixOnly = createOrdinanceBodySchema.safeParse({
        title: "Prefix Only EO",
        number: "EO no.",
        documentType: "Executive Order",
        status: "Approved"
      });
      expect(prefixOnly.success).toBe(false);
    });
  });
});
