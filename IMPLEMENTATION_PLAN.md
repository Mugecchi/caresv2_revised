# CARES — Multi-Agent Implementation Plan & File Ownership Matrix (`IMPLEMENTATION_PLAN.md`)

**Project**: CARES (Legislative & Ordinances Management System + Public Citizen Portal)  
**Phase**: Phase 2 — Implementation Planning & Execution Sequencing  
**Author**: Lead Software Architect  
**Companion Documents**: [`ARCHITECTURE.md`](./ARCHITECTURE.md), [`API_CONTRACTS.md`](./API_CONTRACTS.md), [`REQUIREMENTS.md`](./REQUIREMENTS.md), [`FEATURE_MATRIX.md`](./FEATURE_MATRIX.md), [`USER_ROLES.md`](./USER_ROLES.md)

---

## 1. Dependency Checklist & Package Changes

All dependency installations MUST use `pnpm` workspace filters (`pnpm --filter <pkg> add ...`) and preserve lockfile integrity.

### 1.1 `server` (`server/package.json`)

| Action | Package | Purpose |
| :---: | --- | --- |
| **Remove** | `@prisma/adapter-pg`, `pg`, `@types/pg` | Replace PostgreSQL starter driver with Production MySQL driver (`PCR-01`) |
| **Add (runtime)** | `@prisma/adapter-mariadb`, `mariadb` | Prisma 7 official MySQL/MariaDB JS driver adapter |
| **Add (runtime)** | `bcryptjs` | Pure-JS bcrypt password hashing & `$2y$`/`$2b$`/`$2a$` legacy verification (`SR-02`) |
| **Add (runtime)** | `jsonwebtoken` | HS256 access & refresh JWT signing/verification (`SR-03`) |
| **Add (runtime)** | `cookie-parser` | Parse `cares_access_token` & `cares_refresh_token` HttpOnly cookies |
| **Add (runtime)** | `multer` | Multipart form-data parsing (`memoryStorage`) for documents, reports & avatars (`SR-06`) |
| **Add (runtime)** | `express-rate-limit` | Tiered abuse & brute-force rate limiting (`SR-05`) |
| **Add (dev)** | `@types/bcryptjs`, `@types/jsonwebtoken`, `@types/cookie-parser`, `@types/multer` | Strict TypeScript definitions (zero `any`) |
| **Add (dev)** | `vitest`, `supertest`, `@types/supertest` | Unit & Express API integration test runner |

### 1.2 `client` (`client/package.json`)

| Action | Package | Purpose |
| :---: | --- | --- |
| **Add (runtime)** | `@hookform/resolvers` | Pair React Hook Form v7 with `@repo/shared` Zod v4 schemas |
| **Add (runtime)** | `recharts` | Commercial SaaS responsive charts for Dashboard analytics (`FR-06`) |
| **Add (runtime)** | `sonner` | Accessible toast notifications (success, error, mutation feedback) |
| **Add (dev)** | `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom` | Frontend unit/component verification |

### 1.3 `shared` (`shared/package.json`) & Root (`package.json`)

- `shared` already has `zod@^4.1.12` and `typescript` — **no additional runtime packages needed**.
- Root `package.json`: Add `"test": "pnpm --recursive test"` script (coordinating `server` and `client` Vitest suites) and ensure `"dev"` supports `PORT` / `VITE_PORT` / `VITE_API_URL` overrides without colliding with host ports `5000`/`5173`.

---

## 2. Strict Multi-Agent File Ownership Matrix

To guarantee **zero concurrent file-edit conflicts**, each agent owns exclusively the files/directories assigned below. Shared workspace configuration (`package.json` dependency updates) is sequenced strictly at phase boundaries before parallel work starts.

| Agent | Exclusive Writable Ownership | Strictly Prohibited From Editing |
| --- | --- | --- |
| **`architect`** | `ARCHITECTURE.md`, `API_CONTRACTS.md`, `IMPLEMENTATION_PLAN.md`, `shared/**`, root `package.json` (workspace scripts only) | `DATABASE.md`, `server/prisma/**`, `server/src/**`, `client/src/**` |
| **`database-engineer`** | `DATABASE.md`, `server/prisma/schema.prisma`, `server/prisma/seed.ts`, `server/prisma.config.ts`, `server/src/core/database/**`, `server/package.json` (DB adapter deps only, sequenced before Backend) | `shared/**`, `server/src/modules/**`, `server/src/core/middleware/**`, `client/**` |
| **`ui-ux-designer`** | `DESIGN_SYSTEM.md`, `UI_SPECS.md`, `VISUAL_QA_REPORT.md` | `shared/**`, `server/**`, `client/src/**` (specifies tokens/components; `frontend-engineer` implements) |
| **`backend-engineer`** | `server/package.json` (backend runtime deps), `server/.env.example`, `server/src/config/**`, `server/src/core/errors/**`, `server/src/core/logging/**`, `server/src/core/middleware/**`, `server/src/core/utils/**`, `server/src/modules/**`, `server/src/routes/**`, `server/src/app.ts`, `server/src/server.ts` | `shared/**`, `server/prisma/**`, `server/src/core/database/**`, `client/**`, `**/tests/**` |
| **`frontend-engineer`** | `client/package.json`, `client/.env.example`, `client/index.html`, `client/vite.config.ts`, `client/src/**` | `shared/**`, `server/**`, `**/tests/**` |
| **`qa-engineer`** | `server/vitest.config.ts`, `server/tests/**`, `client/vitest.config.ts`, `client/tests/**`, `QA_REPORT.md` | Production app code (`shared/src/**`, `server/src/**`, `client/src/**`) — files defects back to owning engineer |
| **`security-engineer`** | `SECURITY_AUDIT.md` | Application code — reports findings with severity and exact remediation steps |
| **`auditor`** | `PRODUCTION_AUDIT.md` | Application code — independently executes `typecheck`, `lint`, `test`, `build`, and verifies all gates |

---

## 3. Phased Execution Sequence & Dependency Graph

```mermaid
flowchart TD
    P3A["Stage 3A: Shared Contracts (@repo/shared)\nOwner: architect"]
    P3B_DB["Stage 3B-1: MySQL Schema, Prisma 7 Adapter & Seed\nOwner: database-engineer"]
    P3B_UX["Stage 3B-2: Commercial Design System & UI Specs\nOwner: ui-ux-designer"]
    P3C_BE["Stage 3C: Backend Core & All 9 API Modules\nOwner: backend-engineer"]
    P3D_FE["Stage 3D: Frontend Tokens, UI Primitives & Layout Shells\nOwner: frontend-engineer"]
    P3E_FE["Stage 3E: Frontend Features (Public + Backoffice) & API Integration\nOwner: frontend-engineer"]
    P4_QA["Stage 4: Automated Unit, Integration & E2E Tests\nOwner: qa-engineer"]
    P5_SEC["Stage 5: Independent Security Audit\nOwner: security-engineer"]
    P6_VQA["Stage 6: Live Browser Visual QA (375px / 768px / 1440px)\nOwner: ui-ux-designer"]
    P7_AUD["Stage 7: Final Production Readiness Audit\nOwner: auditor"]

    P3A --> P3B_DB
    P3A --> P3B_UX
    P3B_DB --> P3C_BE
    P3B_UX --> P3D_FE
    P3C_BE --> P3E_FE
    P3D_FE --> P3E_FE
    P3E_FE --> P4_QA
    P3C_BE --> P5_SEC
    P4_QA --> P6_VQA
    P5_SEC --> P7_AUD
    P6_VQA --> P7_AUD
```

---

## 4. Detailed Work Packages by Stage

### Stage 3A — Shared Contracts (`@repo/shared`) — Owner: `architect`
- **Deliverables**:
  - Implement all constants (`shared/src/constants/index.ts`, `roles.ts`, `uploads.ts`) and Zod v4 schemas (`api.schema.ts`, `pagination.schema.ts`, `health.schema.ts`, `auth.schema.ts`, `public.schema.ts`, `ordinance.schema.ts`, `documentation-report.schema.ts`, `sponsor.schema.ts`, `audit-log.schema.ts`, `analytics.schema.ts`, `user.schema.ts`) per `API_CONTRACTS.md` §3.
  - Export everything cleanly through `shared/src/index.ts`.
- **Exit Gate**: `pnpm --filter @repo/shared build && pnpm --filter @repo/shared lint` exits `0` with zero `any`.

### Stage 3B (Parallel) — Database Layer & UI/UX Design Specification
- **Stage 3B-1 (`database-engineer`)**:
  - Author `DATABASE.md` documenting exact MySQL schema compatibility, non-destructive deployment policy, NULL-safe query patterns (`download_count`, `timestamp`, `is_active`), and FK handling (`records_logs` `onDelete: NoAction`).
  - Swap `server/package.json` from `@prisma/adapter-pg`/`pg` to `@prisma/adapter-mariadb`/`mariadb`.
  - Update `server/prisma/schema.prisma` to `provider = "mysql"` with **only** the 6 in-scope models (`ordinances`, `documentation_reports`, `records_logs`, `sponsor`, `users`, `viewers`) matching `database_reference.txt` byte-for-byte.
  - Run `pnpm --filter server db:generate` to generate Prisma 7 client.
  - Implement `server/src/core/database/prisma.ts` (MariaDB adapter pool + singleton + `disconnectDatabase()`) and `server/src/core/database/db-client.ts` (structural `DbClient` type for clean DI).
  - Author idempotent `server/prisma/seed.ts` (dev/staging only — sample admin `$2b$` + legacy `$2y$` staff account, sponsors, active & soft-deleted ordinances, documentation reports, viewers, audit logs).
  - **Exit Gate**: `prisma validate`, `prisma generate`, and `pnpm --filter server typecheck` pass.
- **Stage 3B-2 (`ui-ux-designer`)**:
  - Author `DESIGN_SYSTEM.md` and `UI_SPECS.md` covering civic/institutional commercial SaaS palette, semantic Tailwind CSS v4 tokens, typography, elevation, badge maps, responsive grids (`375px`, `768px`, `1440px`), Base UI `shadcn/ui` component inventory, and exact 4-state (`loading`, `empty`, `error`, `success`) designs for all 10 views in `REQUIREMENTS.md` §5.

### Stage 3C — Backend Core & Domain Modules — Owner: `backend-engineer`
1. **Dependencies & Config**: Add `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `multer`, `express-rate-limit` (+ `@types/*`) to `server/package.json`; update `server/src/config/env.ts` and `server/.env.example`.
2. **Core Infrastructure**:
   - `app-error.ts`, `error-handler.ts`, `not-found.ts`, `logger.ts`, `request-logger.ts`.
   - `password.ts` (`$2y$`->`$2b$` compare + cost 12 hash), `jwt.ts`, `cookies.ts`, `file-security.ts` (magic bytes, UUID save, traversal/symlink-safe `resolveStoredFilePath`, safe unlink), `file-stream.ts`, `csv.ts` (RFC 4180 + formula escaping), `audit-writer.ts`.
   - Middleware: `authenticate.ts`, `authorize.ts` (`requireRole`, `requireFreshRole`), `validate.ts`, `rate-limit.ts`, `upload.ts`, `origin-guard.ts`.
   - Refactor `server/src/app.ts` to export `createApp(deps: AppDependencies)` + update `server/src/server.ts`.
3. **Domain Modules (each thin controller + service + mapper + routes)**:
   - `health/` (`SELECT 1` DB readiness probe)
   - `auth/` (login, refresh, logout, me, profile, avatar upload, change-password)
   - `public/` (ordinances list/search/facets/detail/related resolution, primary & report streaming download with NULL-safe `download_count`, deduplicated `visits`)
   - `analytics/` (dashboard KPIs, status/type breakdowns, visitor trend by range, top 5 downloads, latest 10 non-archived logs)
   - `ordinances/` (Active/Trash list, detail, backoffice file stream, create/update with optional primary file, soft-delete, restore — all mutations transactional with `records_logs`)
   - `documentation-reports/` (list per ordinance, upload, edit/replace file, delete + safe unlink, backoffice stream — all mutations transactional with `records_logs`)
   - `sponsors/` (list/filter, create with duplicate check, update, toggle `is_active`, Admin-only delete)
   - `audit-logs/` (filterable list with `staff` archived isolation, formula-safe CSV export, Admin-only archive & restore)
   - `users/` (authenticated avatar stream, Admin-only list/detail/create/edit/reset-password/safeguarded delete detaching `records_logs.user_id = NULL` inside `$transaction`)
- **Exit Gate**: `pnpm --filter server typecheck && pnpm --filter server lint && pnpm --filter server build` exit `0`.

### Stage 3D — Frontend Design Tokens, UI Primitives & Layout Shells — Owner: `frontend-engineer`
*(Can begin as soon as Stage 3B-2 `DESIGN_SYSTEM.md` & `UI_SPECS.md` are complete; zero overlap with `backend-engineer`.)*
- Add `@hookform/resolvers`, `recharts`, `sonner` to `client/package.json`.
- Update `client/vite.config.ts` to support `VITE_PORT` override (default `5173`, configurable e.g. `5174` when `5173` is occupied) and update `client/.env.example`.
- Implement semantic Tailwind CSS v4 tokens in `client/src/styles/globals.css` matching `DESIGN_SYSTEM.md`.
- Build/install shadcn/ui (Base UI) primitives in `client/src/components/ui/**` and reusable 4-state feedback components in `client/src/components/feedback/**`.
- Implement `client/src/lib/api-client.ts` (Axios `withCredentials: true`, single-flight 401 refresh queue), `query-keys.ts`, `formatters.ts`, `client/src/stores/auth.store.ts`.
- Build `PublicLayout`, `AuthLayout`, `BackofficeLayout` (with role-aware nav & mobile drawer), `AppProviders`, and `AppRouter` + route guards (`RequireAuth`, `RequireRole`, `GuestOnly`).

### Stage 3E — Frontend Domain Features & Full Integration — Owner: `frontend-engineer`
Implement every feature module in `client/src/features/**` with full `loading`, `empty`, `error`, and `success` states:
1. `public-portal/`: Public Ordinances Directory (`/`, `/ordinances`) with URL-synced search/filters/sort/pagination, active filter chips, session-deduplicated visit telemetry; Public Ordinance Detail (`/ordinances/:id`) with primary file preview/download, clickable related ordinances, and attached documentation reports list.
2. `auth/`: Login Page (`/login`) with React Hook Form + Zod, accessible error/rate-limit alerts, post-login redirect.
3. `dashboard/`: Backoffice Dashboard (`/admin/dashboard`) with date-range selector (`7d`/`30d`/`90d`/`12m`/`all`), KPI cards, Recharts visualizations, top downloaded table, recent audit feed.
4. `ordinances/`: Ordinances Table (`/admin/ordinances`) with Active/Trash tabs, search/filters, soft-delete/restore dialogs; Create/Edit Ordinance (`/admin/ordinances/new`, `/admin/ordinances/:id`) with active sponsor combobox + legacy free-text support, primary file upload dropzone, and embedded **Documentation Reports Panel** (upload/edit/delete/preview).
5. `sponsors/`: Sponsors Manager (`/admin/sponsors`) with search, status filter, active toggle switch, create/edit dialog, Admin-only delete dialog.
6. `audit-logs/`: Audit Trail (`/admin/audit-logs`) with user/ordinance/action/date filters, sanitized CSV export download, Admin-only "Include Archived" toggle + Archive/Restore actions.
7. `users/`: Admin User Management (`/admin/users`, guarded by `RequireRole("admin")`) with user table, create/edit user + avatar upload modal, reset password modal, safeguarded delete modal (displaying self-delete / last-admin errors cleanly).
8. `profile/`: Self-Profile Settings (`/admin/profile`) with editable profile fields (read-only username/role), avatar uploader, and change-password form.
- **Exit Gate**: `pnpm typecheck && pnpm lint && pnpm build` exit `0` across all 3 workspaces.

### Stage 4 — Automated QA Testing — Owner: `qa-engineer`
- Author & execute **Unit Tests** (`server/tests/unit/**`):
  - Legacy PHP `$2y$` + Node `$2b$`/`$2a$` bcrypt verification & hashing.
  - `normalizeUserRole` mapping & fail-closed behavior (`null`/`""`/unknown).
  - `file-security.ts` magic-byte checks (valid PDF/DOCX/PNG vs. disguised `.exe` renamed `.pdf`), path traversal rejection (`../`, null byte, symlink escape), legacy prefix stripping.
  - `csv.ts` RFC 4180 quoting & formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`).
  - `@repo/shared` Zod schemas (strict profile rejection of `role`, password policy, pagination bounds).
- Author & execute **API Integration Tests** (`server/tests/integration/**`, Vitest + Supertest):
  - Works seamlessly against real MySQL (`TEST_DATABASE_URL`) **and** via the test-only `server/tests/helpers/in-memory-db.ts` `DbClient` harness when local `mysqld` is unavailable.
  - Covers every module: Public soft-delete isolation (`404` on detail, primary download, and child report download), NULL-safe `download_count` (`NULL -> 1 -> 2`), deduplicated `POST /public/visits`, login/refresh/logout cookies, Staff vs Admin RBAC (`403` on users, sponsor delete, audit archive, `includeArchived=true`), privilege-escalation block on `PATCH /auth/profile`, transactional ordinance/report mutations + `records_logs` creation, safeguarded user delete detaching `records_logs.user_id = NULL` + self-delete (`400`) + last-admin (`409`), rate limiting (`429`), and health endpoint (`200`/`503`).
- Author & execute **Frontend Tests** (`client/tests/**`): Core rendering, 4-state UI checks, route guards, and form validation.
- Deliver `QA_REPORT.md` with verbatim command outputs.

### Stage 5 — Independent Security Audit — Owner: `security-engineer`
- Independently inspect all auth, RBAC (`requireAuth`, `requireRole`, `requireFreshRole`), Zod validation, cookie/CORS/Origin guards, rate limiting, upload magic-byte & path-traversal defenses, CSV escaping, Prisma parameterized raw queries, dependency CVEs (`pnpm audit`), and OWASP Top 10 controls.
- Deliver `SECURITY_AUDIT.md`. All High/Critical findings MUST be resolved by the owning engineer and re-verified before release.

### Stage 6 — Live Browser Visual QA — Owner: `ui-ux-designer`
- Boot backend (`PORT=5050 CLIENT_URL=http://localhost:5174`) and frontend (`VITE_PORT=5174 VITE_API_URL=http://localhost:5050/api/v1`) against a seeded local MySQL instance (e.g., Docker MySQL or local test MySQL seeded via `server/prisma/seed.ts`).
- Inspect Public Portal, Ordinance Detail, Login, Dashboard, Ordinances (Active/Trash + Edit/Reports), Sponsors, Audit Logs, Users, and Profile across `375px`, `768px`, and `1440px` viewports.
- Verify WCAG AA contrast, keyboard focus, zero horizontal overflow, zero console errors, and clean 4-state transitions. Deliver `VISUAL_QA_REPORT.md`.

### Stage 7 — Final Production Readiness Audit — Owner: `auditor`
- Independently execute and record real output for:
  - `pnpm typecheck`
  - `pnpm lint`
  - `pnpm test`
  - `pnpm build`
- Verify non-destructive MySQL schema compliance (exact 6 models, zero destructive migrations), `.env.example` completeness, secret hygiene, security audit sign-off, and visual QA sign-off. Deliver `PRODUCTION_AUDIT.md`.

---

## 5. Local Development & Port Override Protocol

Because host ports `5000` and `5173` may be occupied on local dev machines:
- Backend reads `PORT` (e.g., `PORT=5050`) and `CLIENT_URL` (e.g., `CLIENT_URL=http://localhost:5174`).
- Frontend reads `VITE_PORT` (e.g., `VITE_PORT=5174`) and `VITE_API_URL` (e.g., `VITE_API_URL=http://localhost:5050/api/v1`).
- Example non-colliding launch command:
  ```bash
  PORT=5050 CLIENT_URL=http://localhost:5174 pnpm --filter server dev
  VITE_PORT=5174 VITE_API_URL=http://localhost:5050/api/v1 pnpm --filter client dev
  ```

---

## 6. Global Definition of Done (Release Quality Gates)

- [ ] `@repo/shared`, `server`, and `client` compile with `pnpm typecheck` (exit code `0`, zero `any`).
- [ ] `pnpm lint` passes with zero errors.
- [ ] `pnpm test` executes and passes all unit, API integration, and frontend tests.
- [ ] `pnpm build` succeeds cleanly across all workspaces.
- [ ] Production MySQL schema in `server/prisma/schema.prisma` matches the exact 6 in-scope models from `database_reference.txt` with zero destructive changes.
- [ ] Zero mock/fake data exists anywhere in `server/src/**` or `client/src/**`.
- [ ] `SECURITY_AUDIT.md`, `QA_REPORT.md`, `VISUAL_QA_REPORT.md`, and `PRODUCTION_AUDIT.md` all record **PASS** with zero unresolved High/Critical defects.
