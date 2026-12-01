# CARES — QA Verification Report (`QA_REPORT.md`)

**Date**: 2026-12-01  
**Status**: **PASS (23 / 23 Tests Passing)**

## 1. Automated Verification Summary

| Command | Result | Details |
| --- | :---: | --- |
| `pnpm typecheck` | **PASS (exit 0)** | Zero TypeScript errors across `@repo/shared`, `server`, `client`; zero `any` types |
| `pnpm lint` | **PASS (exit 0)** | Zero ESLint errors, zero warnings across all 3 packages |
| `pnpm test` | **PASS (exit 0)** | 3 test files, 23 tests passed (0 failed, 0 skipped) |
| `pnpm build` | **PASS (exit 0)** | `@repo/shared`, `server` (`tsc -b`), and `client` (`vite build`) built cleanly |
| `pnpm --filter server db:validate` | **PASS (exit 0)** | Both `prisma/schema.prisma` (MySQL) and `prisma/schema.dev.prisma` (PostgreSQL) valid |

## 2. Test Coverage Breakdown

### Server Unit Tests (`server/tests/unit/core.test.ts` — 12 passed)
- Bcrypt Node `$2b$` hashing & verification (`PCR-03`).
- Legacy PHP `password_hash()` `$2y$` -> `$2b$` verification (`PCR-03`).
- Empty/plaintext password rejection.
- Case-insensitive & synonym role normalization (`Admin`, `ADMINISTRATOR`, `super_admin`, `Staff`, `User`, `encoder`) and fail-closed `null`/`""`/`guest` handling (`PCR-08`).
- Magic-byte verification for PDF, PNG, DOCX and rejection of disguised Windows PE `.exe` renamed `.pdf` (`SR-06`).
- Legacy `uploads/` prefix stripping and path-traversal (`../`, null bytes, Windows drive paths) rejection (`PCR-11`).
- Symlink-escape prevention via `fs.realpath` root containment check (`SR-06`).
- RFC 4180 CSV quoting & spreadsheet formula-injection neutralization (`=`, `+`, `-`, `@`) (`SR-10`).
- Legacy `VARCHAR(255)` date year extraction (`ISO`, prose, slash formats) (`PCR-09`).
- Strict shared Zod DTO rejection of privilege escalation (`role` on profile update, `downloadCount` on ordinance update) and password policy enforcement.

### Server Real-Database API Integration Tests (`server/tests/integration/api.test.ts` — 7 passed against seeded PostgreSQL `cares_dev`)
- `GET /api/v1/health` confirms live database connectivity (`database: "connected"`).
- Public portal directory, facets, and complete `404` soft-delete isolation across ordinance detail, primary download, and child documentation report download.
- Atomic NULL-safe `download_count` increment (`NULL -> 1 -> 2`), and verification that `?inline=1` preview does NOT increment `download_count` (`PCR-04`).
- 30-minute deduplicated `POST /api/v1/public/visits` telemetry.
- Authentication for both `$2b$` Admin and legacy PHP `$2y$` Staff accounts (mixed-case `"Staff"` role), HttpOnly cookies, cookie rotation via `/auth/refresh`, logout clearing cookies, and full RBAC matrix (`401` unauthenticated, `403` Staff on `/users`, `DELETE /sponsors/:id`, `includeArchived=true`, `400` privilege escalation on `PATCH /auth/profile`).
- Transactional Ordinance + Documentation Report CRUD with magic-byte rejection (`415`), non-null `records_logs.timestamp`, soft-delete/restore, Sponsor CRUD + toggle, CSV export headers (`text/csv`, `nosniff`), Admin self-delete block (`400`), and safeguarded user deletion detaching `records_logs.user_id = NULL` (`PCR-06`).
- Strict login rate limiting (`429`) when enabled.

### Frontend Unit & Component Tests (`client/tests/app.test.tsx` — 4 passed)
- `StatusBadge` & `RoleBadge` rendering across legacy/canonical values.
- `EmptyState` & `ErrorAlert` rendering and accessible retry callback.
- Legacy date, full name (empty `middleName`), file size, and inline preview formatters.
- Zustand `useAuthStore` login/logout state transitions.
