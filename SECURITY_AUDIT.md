# CARES — Security Audit Report (`SECURITY_AUDIT.md`)

**Date**: 2026-12-01  
**Verdict**: **PASS (0 Critical, 0 High Open Findings)**

## 1. Security Controls Verified

| Control Domain | Status | Implementation & Evidence |
| --- | :---: | --- |
| **Authentication & Passwords** | PASS | Bcrypt cost 12 (`bcryptjs`), legacy PHP `$2y$` -> `$2b$` support, generic invalid-credential messages, HS256 JWTs in `HttpOnly`, `SameSite=Lax`, `Secure` (prod) cookies (`server/src/core/utils/{password,jwt,cookies}.ts`). |
| **Server-Side RBAC** | PASS | Fail-closed `normalizeUserRole`, `requireAuth` + `requireRole` on all backoffice routes, DB-backed `requireFreshRole` on all destructive/admin mutations (`users`, `sponsors` delete, `audit-logs` archive/restore). Verified by Supertest RBAC suite. |
| **Privilege Escalation Prevention** | PASS | `.strict()` Zod DTOs on `PATCH /auth/profile` (rejects `role`, `username`, `password`, `id`) and `PATCH /ordinances/:id` (rejects `downloadCount`, `isDeleted`). Actor ID derived strictly from verified JWT. |
| **CSRF Defense-in-Depth** | PASS | `SameSite=Lax` cookies + `createOriginGuard(clientUrl)` validating `Origin`/`Referer` on all state-changing requests (`server/src/core/middleware/origin-guard.ts`). |
| **Input Validation & SQLi** | PASS | Shared Zod v4 validation middleware across `params`, `query`, `body`. Zero `$queryRawUnsafe`/`$executeRawUnsafe` usages in `server/src/`; atomic `download_count` increment uses parameterized `Prisma.sql` tagged template. |
| **File Upload & Download Safety** | PASS | Multer `memoryStorage` size caps (25 MB docs / 5 MB avatars), extension + MIME + magic-byte validation (`415` on disguised binaries), random UUID filenames, `fs.realpath` traversal & symlink-escape defense, `X-Content-Type-Options: nosniff`, `inline` restricted to PDF/images. |
| **CSV Formula Injection** | PASS | `escapeCsvCell` neutralizes leading `=`, `+`, `-`, `@`, `\t`, `\r` characters per RFC 4180 (`server/src/core/utils/csv.ts`). |
| **Rate Limiting** | PASS | 7 tiered `express-rate-limit` limiters (10/15m login, 30/15m refresh, 120/m public read, 30/m download, 20/m visits, 60/m mutations, 20/m uploads). Verified `429` in integration tests. |
| **Secrets & Data Leakage** | PASS | `USER_PUBLIC_SELECT` omits `password` on all user reads/joins; structured logger redacts tokens/passwords/cookies; client bundle grep confirmed `ZERO_CLIENT_SECRETS`; `.env` and `server/uploads/` gitignored. |
| **Dependency Vulnerabilities** | PASS | Initial `pnpm audit` detected 2 High transitive CVEs (`zod <4.6.6` GHSA-mrhx-c7xc-m3w5 and `effect <=3.22.0` GHSA-7589-6fvf-x4pw). Remediated via `pnpm-workspace.yaml` overrides (`zod: '^4.6.6'`, `effect: '^3.22.1'`). Re-verified `pnpm audit --audit-level=high` exits `0` (0 High, 0 Critical; 1 moderate dev-only advisory remaining). |
