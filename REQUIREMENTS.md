# CARES — Software Requirements Specification (`REQUIREMENTS.md`)

**Project**: CARES (Legislative & Ordinances Management System + Public Citizen Portal)  
**Version**: 2.0 (Non-Destructive Production Modernization)  
**Phase**: Phase 1 — Requirements Discovery  
**Status**: Authoritative Baseline for Phase 2 Architecture Planning  

---

## 1. Executive Summary & Product Goals

CARES is a full-stack legislative records management platform and public transparency portal designed to manage local ordinances, resolutions, supporting documentation reports, legislative sponsors, staff accounts, audit trails, and public portal visitor telemetry.

This release modernizes the CARES application onto a strict TypeScript monorepo (`React 19 + Vite + Tailwind CSS v4 + shadcn/ui` frontend, `Express 5 + Prisma 7` backend, shared `Zod v4` contracts) while maintaining **strict, non-destructive, drop-in compatibility** with the existing production MySQL database, existing PHP/Node bcrypt password hashes, and existing local filesystem document uploads.

### Core Product Goals
1. **Transparent Public Access**: Provide citizens with a fast, accessible, no-login portal to discover, filter, read, and download active ordinances and their attached documentation reports.
2. **Structured Legislative Backoffice**: Equip authenticated staff and administrators with a commercial-grade management console for ordinances, supporting reports, sponsors, analytics, audit trails, and user administration.
3. **Zero-Disruption Production Compatibility**: Connect directly to the existing production MySQL schema without renaming columns, dropping tables, breaking nullable fields, or invalidating existing user credentials or uploaded files.
4. **Security & Auditability by Default**: Enforce server-side RBAC, Zod input validation, bcrypt `$2y$`/`$2b$`/`$2a$` compatibility, HttpOnly JWT cookie sessions, rate limiting, safe file upload/download handling, and comprehensive `records_logs` audit trails.

---

## 2. Current Codebase & Technical Stack Inventory

Verified against the repository root (`package.json`), `client/package.json`, `server/package.json`, `shared/package.json`, and `server/prisma/schema.prisma`.

### 2.1 Monorepo & Package Versions

| Layer | Package / Tool | Installed Version | Notes |
| --- | --- | --- | --- |
| Workspace | `pnpm` | `11.11.0` | Monorepo (`client`, `server`, `shared`) |
| Language | `typescript` | `~6.0.3` | Strict mode across all packages; zero `any` |
| Validation | `zod` | `^4.1.12` | Shared across `shared`, `client`, and `server` |
| Frontend Core | `react`, `react-dom`, `vite` | `^19.3.1`, `^8.3.6` | SPA with `@vitejs/plugin-react` `^6.1.2` |
| Routing | `react-router` | `^7.9.5` | Client-side routing for Public & Backoffice |
| Server State | `@tanstack/react-query` | `^5.90.0` | Caching, queries, mutations, invalidation |
| Client State | `zustand` | `^5.0.8` | Auth/session & UI state |
| Forms | `react-hook-form` | `^7.65.0` | Paired with Zod schemas (`@hookform/resolvers` to be added in Phase 2/3) |
| UI & Styling | `tailwindcss`, `@tailwindcss/vite`, `@base-ui/react`, `shadcn`, `lucide-react` | `^4.1.16`, `^1.0.0`, `^3.0.0`, `^0.468.0` | `style: "base-nova"` in `client/components.json` |
| HTTP Client | `axios` | `^1.12.2` | Configured with `withCredentials: true` |
| Backend Core | `express`, `helmet`, `cors`, `dotenv` | `^5.1.0`, `^8.1.0`, `^2.8.5`, `^16.6.1` | REST API mounted at `/api/v1` |
| ORM | `prisma`, `@prisma/client` | `^7.0.0` | Configured via `server/prisma.config.ts` |
| Starter DB Driver | `@prisma/adapter-pg`, `pg` | `^7.0.0`, `^8.16.3` | **MUST BE REPLACED** with MySQL adapter (see §2.2) |
| Linting / Formatting | `eslint`, `typescript-eslint`, `prettier` | `^9.39.1`, `^8.48.1`, `^3.6.2` | Root quality gates (`lint`, `typecheck`, `build`) |

### 2.2 Critical Architectural Constraint: PostgreSQL Starter to Production MySQL Migration
The repository starter template currently configures PostgreSQL (`provider = "postgresql"` in `server/prisma/schema.prisma`, `@prisma/adapter-pg` and `pg` in `server/package.json`, `PrismaPg` in `server/src/core/database/prisma.ts`, and `postgresql://` in `server/.env.example`).

**Mandatory Phase 2/3 Task**:
- Switch `server/prisma/schema.prisma` to `provider = "mysql"` matching the exact 6 in-scope models from `database_reference.txt`.
- Replace `@prisma/adapter-pg`, `pg`, and `@types/pg` with the Prisma 7-compatible MySQL/MariaDB driver adapter (`@prisma/adapter-mariadb` + `mariadb` driver, or verified Prisma 7 MySQL adapter).
- Update `server/src/core/database/prisma.ts`, `server/src/config/env.ts`, and `server/.env.example` for `mysql://` connection URLs.
- Keep `server/src/modules/health/` upgraded to perform an actual lightweight database connectivity probe (`SELECT 1`) in readiness checks.

---

## 3. Domain Data Model (6 Strictly In-Scope Production Models)

Derived directly from `database_reference.txt`. Table names, column names, types, nullability, indexes, and foreign-key names **MUST NOT** be altered in ways that break existing production MySQL tables.

| Model (MySQL Table) | Primary Key | Key Columns & Production Types | Relations & Constraints |
| --- | --- | --- | --- |
| `ordinances` | `id` (`Int`, AI) | `title` (`Text?`), `number` (`VarChar(50)?`), `date_issued` (`VarChar(255)?`), `details` (`Text?`), `date_effectivity` (`VarChar(255)?`), `status` (`VarChar(50)?`), `related_ordinances` (`Text?`), `file_path` (`VarChar(255)?`), `document_type` (`VarChar(50)?`), `is_deleted` (`Boolean`, default `false`), `sponsor` (`VarChar(255)?`), `download_count` (`Int?`) | Has many `documentation_reports`, `records_logs`. Soft-deleted via `is_deleted`. |
| `documentation_reports` | `id` (`Int`, AI) | `ordinance_id` (`Int?`), `related_documents` (`Text?`), `filepath` (`Text?`) | FK `documentation_reports_ibfk_1` -> `ordinances.id` (`onDelete: Cascade, onUpdate: NoAction`), index `ordinance_id`. |
| `records_logs` | `id` (`Int`, AI) | `user_id` (`Int?`), `ordinance_id` (`Int?`), `action` (`Text?`), `timestamp` (`DateTime(0)?`), `deleted_at` (`DateTime(0)?`) | FK `records_logs_ibfk_1` -> `users.id` (`NoAction/NoAction`), FK `records_logs_ibfk_2` -> `ordinances.id` (`NoAction/NoAction`), indexes `user_id`, `records_logs_ibfk_2`. |
| `sponsor` | `sponsor_id` (`Int`, AI) | `sponsor_name` (`VarChar(255)`), `is_active` (`Boolean?`, default `true`), `title` (`VarChar(255)?`) | Standalone lookup/directory table (referenced by name in `ordinances.sponsor`). |
| `users` | `id` (`Int`, AI) | `username` (`VarChar(50)`, unique `username`), `password` (`VarChar(255)`), `role` (`VarChar(50)?`), `user_firstname` (`VarChar(250)`), `user_middlename` (`VarChar(250)`), `user_lastname` (`VarChar(250)`), `user_office` (`VarChar(250)`), `user_email` (`VarChar(250)`), `user_image` (`VarChar(250)?`) | Has many `records_logs`. `password` stores bcrypt hashes (`$2y$`, `$2a$`, `$2b$`). |
| `viewers` | `id` (`Int`, AI) | `ip_address` (`VarChar(45)?`), `user_agent` (`Text?`), `timestamp` (`DateTime(0)?`, default `now()`) | Append-only public portal visit telemetry. |

---

## 4. Functional Requirements (`FR-*`)

### FR-01: Public Citizen Portal — Ordinances Directory, Search & Multi-Facet Filtering
- **Actors**: Public Citizen (unauthenticated), Staff, Admin.
- **Entry Condition**: User navigates to `/` or `/ordinances`.
- **Workflow**:
  1. System fetches paginated ordinances where `is_deleted = false`.
  2. User can search by keyword across `title`, `number`, `details`, `sponsor`, and `related_ordinances`.
  3. User can filter by `status`, `document_type`, `sponsor`, and `year` (matched against `date_issued` string safely).
  4. User can sort by newest ID (`id DESC`), oldest ID (`id ASC`), `number`, or `download_count DESC`.
  5. Filter dropdown options for `status`, `document_type`, `sponsor`, and `year` are dynamically supplied by the backend from distinct non-deleted production values so legacy values remain discoverable.
- **Validation & Business Rules**:
  - Pagination parameters (`page >= 1`, `limit` 1–50, default 12) validated via shared Zod schema.
  - Soft-deleted records (`is_deleted = true`) MUST NEVER appear in public responses, search results, or filter facets.
  - Nullable columns (`title`, `number`, `date_issued`, `status`, `sponsor`, `download_count`) render graceful fallbacks (e.g., `"Untitled Ordinance"`, `"—"`, `0`).
- **Acceptance Criteria**:
  - [ ] `GET /api/v1/public/ordinances` returns only records where `is_deleted = false` with accurate `pagination` metadata (`page`, `limit`, `total`, `totalPages`).
  - [ ] Searching a known ordinance number or title substring returns matching active ordinances and excludes non-matching or soft-deleted records.
  - [ ] Applying combined filters (`status` + `document_type` + `sponsor` + `year`) returns the exact intersection and reflects active filter chips in the UI with a "Clear filters" action.
  - [ ] Changing page or sort updates URL query parameters so links are shareable and survive browser refresh.

### FR-02: Public Citizen Portal — Ordinance Detail, Related Ordinances & Primary File Download
- **Actors**: Public Citizen (unauthenticated), Staff, Admin.
- **Entry Condition**: User clicks an ordinance card/row or navigates to `/ordinances/:id`.
- **Workflow**:
  1. System loads the ordinance by numeric `id` where `is_deleted = false`, including its `documentation_reports` list.
  2. Detail view displays `number`, `title`, `document_type`, `status`, `sponsor`, `date_issued`, `date_effectivity`, full `details`, `download_count`, `related_ordinances`, primary document preview/download action, and attached documentation reports.
  3. If `related_ordinances` contains identifiable ordinance numbers or IDs matching active ordinances, the UI displays clickable links alongside the raw text reference; otherwise it renders the raw text safely (no XSS).
  4. Clicking **Download Primary Document** calls `GET /api/v1/public/ordinances/:id/download` (or preview via `?inline=1`), atomically increments `download_count` (handling `NULL` as `0 -> 1`), and streams the file with safe `Content-Type` and `Content-Disposition` headers.
- **Validation & Business Rules**:
  - Non-numeric or negative `:id` returns `400 Bad Request`.
  - Missing or soft-deleted (`is_deleted = true`) ordinance returns `404 Not Found` on both detail and download endpoints.
  - Inline preview (`?inline=1`) is allowed only for safe inline types (`application/pdf`, safe images) and does not increment `download_count` unless explicitly downloading; attachment download (`GET /download`) increments `download_count` by 1.
  - If `file_path` is null/empty or the physical file is missing on disk, return `404 Not Found` with a clear user-facing error message without leaking filesystem paths.
- **Acceptance Criteria**:
  - [ ] Navigating to an active ordinance displays all populated metadata fields and attached documentation reports.
  - [ ] Navigating to a soft-deleted ordinance ID returns `404 Not Found` and renders a "Not Found" state in the UI.
  - [ ] Downloading a primary ordinance file whose `download_count` is `NULL` updates `download_count` to `1`; a subsequent download updates it to `2`.
  - [ ] Downloaded response streams the exact file bytes with sanitized `Content-Disposition` filename and `X-Content-Type-Options: nosniff`.

### FR-03: Public Citizen Portal — Documentation Reports Viewing & Download
- **Actors**: Public Citizen (unauthenticated), Staff, Admin.
- **Entry Condition**: User views the "Supporting Documentation Reports" section on `/ordinances/:id`.
- **Workflow**:
  1. Lists every `documentation_reports` row linked to the active ordinance, showing `related_documents` (title/description) and file type indicator.
  2. Clicking **Download** invokes `GET /api/v1/public/documentation-reports/:id/download` to stream the file safely.
- **Validation & Business Rules**:
  - Download endpoint MUST verify the parent `ordinances` record exists and has `is_deleted = false`; orphaned reports (`ordinance_id = null`) or reports belonging to soft-deleted ordinances MUST return `404 Not Found`.
- **Acceptance Criteria**:
  - [ ] Public users can list and download every attached report belonging to an active ordinance.
  - [ ] Attempting to download a report attached to a soft-deleted ordinance returns HTTP `404`.
  - [ ] Missing physical file on disk returns HTTP `404` with a non-technical message and zero server path disclosure.

### FR-04: Public Citizen Portal — Visitor Telemetry Recording (`viewers`)
- **Actors**: Public Citizen (unauthenticated).
- **Entry Condition**: User visits the public portal (`/` or `/ordinances` or `/ordinances/:id`).
- **Workflow**:
  1. Frontend triggers a lightweight fire-and-forget `POST /api/v1/public/visits` once per browser session (guarded client-side via `sessionStorage` and server-side via short-window deduplication).
  2. Backend extracts client IP (respecting configured `trust proxy`, truncated to max 45 chars for `VARCHAR(45)`) and `User-Agent` header (truncated safely) and inserts a row into `viewers` with current `timestamp`.
- **Validation & Business Rules**:
  - Server deduplicates identical `(ip_address, user_agent)` within a 30-minute window to prevent table flooding from rapid refreshes or automated polling.
  - Endpoint is rate-limited independently and never blocks or breaks public portal rendering if it fails.
- **Acceptance Criteria**:
  - [ ] First visit from a new client inserts 1 row into `viewers` with valid `ip_address` (<= 45 chars), `user_agent`, and `timestamp`.
  - [ ] A second call from the same IP and User-Agent within 30 minutes returns HTTP `200`/`204` without inserting a duplicate row.
  - [ ] A simulated failure of `POST /api/v1/public/visits` does not display an error banner or disrupt public browsing.

### FR-05: Authentication & Session Lifecycle
- **Actors**: Staff, Admin (unauthenticated at entry).
- **Entry Condition**: User navigates to `/login` (or accesses a protected `/admin/*` route and is redirected to `/login?redirect=...`).
- **Workflow**:
  1. User enters `username` and `password` and submits `POST /api/v1/auth/login`.
  2. Backend looks up `users` by `username`, verifies password against `users.password` supporting PHP `$2y$` as well as `$2a$`/`$2b$` bcrypt hashes, normalizes `users.role` case-insensitively (`admin` | `staff`), and fails closed if role is invalid/null.
  3. On success, backend issues signed short-lived JWT access token (e.g., 15m) and refresh token (e.g., 7d) in `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookies, and returns sanitized user profile (excluding `password`).
  4. On page reload, frontend calls `GET /api/v1/auth/me` to hydrate session; expired access tokens silently refresh via `POST /api/v1/auth/refresh`.
  5. Clicking **Sign Out** calls `POST /api/v1/auth/logout`, clears auth cookies, resets Zustand auth store and TanStack Query cache, and redirects to `/login`.
- **Validation & Business Rules**:
  - Login errors MUST return a generic `"Invalid username or password"` (`401`) to prevent username enumeration.
  - `POST /api/v1/auth/login` is strictly rate-limited (e.g., max 10 requests per 15 minutes per IP + username key).
  - Password hash is NEVER included in any API response or log output.
- **Acceptance Criteria**:
  - [ ] A production user with a PHP `$2y$10$...` bcrypt hash can log in successfully.
  - [ ] A user with a Node `$2b$12$...` bcrypt hash can log in successfully.
  - [ ] Submitting wrong credentials returns `401` with identical message whether the username exists or not.
  - [ ] `GET /api/v1/auth/me` returns `401` when unauthenticated and `200` with sanitized user data (no `password` field) when authenticated.
  - [ ] After `POST /api/v1/auth/logout`, subsequent calls to protected routes return `401`.

### FR-06: Backoffice Dashboard & Executive Analytics
- **Actors**: Staff, Admin.
- **Entry Condition**: Authenticated user navigates to `/admin` (or `/admin/dashboard`).
- **Workflow**:
  1. System fetches aggregated KPIs and analytics via `GET /api/v1/analytics/dashboard` (supporting date-range presets: `7d`, `30d`, `90d`, `12m`, `all`).
  2. Displays KPI cards: Total Active Ordinances, Soft-Deleted Ordinances, Total Downloads (sum of `COALESCE(download_count, 0)`), Total Documentation Reports, Active Sponsors, Total Portal Visits (`viewers`), and Visits in Selected Period.
  3. Displays visual breakdowns: Ordinances by `status`, Ordinances by `document_type`, Visitor Traffic trend over time, Top 5 Most Downloaded Ordinances, and Recent Audit Activity (latest 10 non-archived `records_logs` entries).
- **Validation & Business Rules**:
  - All analytics queries execute server-side in Prisma/SQL with `NULL`-safe aggregations (`COALESCE`).
  - Date range query parameter is validated by Zod enum.
- **Acceptance Criteria**:
  - [ ] KPI cards match exact database counts/sums (including records where `download_count` is `NULL`).
  - [ ] Switching date range (`7d` vs `30d` vs `90d`) updates visitor trend series and period visit count without stale data.
  - [ ] Unauthenticated requests to `/api/v1/analytics/dashboard` return `401`.

### FR-07: Backoffice Ordinances Management (CRUD, File Upload, Soft Delete & Restore)
- **Actors**: Staff, Admin.
- **Entry Condition**: Authenticated user navigates to `/admin/ordinances`.
- **Workflow**:
  1. **List & Tabs**: Displays paginated table with tabs for **Active (`is_deleted = false`)** and **Trash / Archived (`is_deleted = true`)**, search box, and filters (`status`, `document_type`, `sponsor`).
  2. **Create**: User fills form (`title`, `number`, `document_type`, `status`, `date_issued`, `date_effectivity`, `sponsor` picker/combobox sourced from active `sponsor` records + free text support, `related_ordinances`, `details`, optional primary document upload) and submits `POST /api/v1/ordinances`.
  3. **Edit**: User updates metadata and optionally uploads a replacement primary file via `PATCH /api/v1/ordinances/:id`.
  4. **Soft Delete**: User confirms soft-deletion via `DELETE /api/v1/ordinances/:id`, setting `is_deleted = true` (record is NEVER hard-deleted).
  5. **Restore**: From the Trash tab, user restores a soft-deleted ordinance via `POST /api/v1/ordinances/:id/restore`, setting `is_deleted = false`.
  6. **Audit Logging**: Every Create, Update, File Replacement, Soft Delete, and Restore atomically writes a `records_logs` entry inside a Prisma `$transaction`.
- **Validation & Business Rules**:
  - On create/update: `title` required (1–1000 chars), `number` required (1–50 chars), `document_type` (1–50 chars), `status` (1–50 chars), `date_issued` (optional, max 255 chars; UI date picker writes `YYYY-MM-DD`, while existing legacy strings remain editable without breaking), `date_effectivity` (optional, max 255 chars), `sponsor` (optional, max 255 chars).
  - Primary file upload validated per File Upload Policy (`FEATURE_MATRIX.md` §6): PDF/DOC/DOCX up to 25 MB, verified MIME + magic bytes.
  - `download_count` is initialized to `0` on new ordinances and cannot be arbitrarily spoofed via standard update DTO.
- **Acceptance Criteria**:
  - [ ] Creating an ordinance with a valid PDF saves the row (`is_deleted = false`, `download_count = 0`), stores the file in the uploads directory, and creates a `records_logs` entry with `user_id`, `ordinance_id`, `action`, and `timestamp`.
  - [ ] Editing an ordinance persists changes and logs an update action in `records_logs`.
  - [ ] Soft-deleting an ordinance sets `is_deleted = true`, immediately hides it from `/api/v1/public/ordinances`, moves it to the Backoffice Trash tab, and logs the action.
  - [ ] Restoring a soft-deleted ordinance sets `is_deleted = false`, makes it visible again on the Public Portal, and logs the restore action.
  - [ ] Attempting to upload a disguised executable (e.g., `.exe` renamed to `.pdf`) is rejected with HTTP `400` and no file is left on disk.

### FR-08: Backoffice Documentation Reports Management (Per Ordinance)
- **Actors**: Staff, Admin.
- **Entry Condition**: Authenticated user opens an ordinance's detail/edit screen (`/admin/ordinances/:id`) and navigates to the **Documentation Reports** panel.
- **Workflow**:
  1. Lists all `documentation_reports` attached to that ordinance.
  2. **Upload / Add**: User provides `related_documents` label/description and selects a supporting file (`POST /api/v1/ordinances/:ordinanceId/documentation-reports`).
  3. **Update**: User edits `related_documents` label and/or replaces the file (`PATCH /api/v1/documentation-reports/:id`).
  4. **Delete**: User confirms deletion (`DELETE /api/v1/documentation-reports/:id`), removing the DB row and safely unlinking the file if it resides in managed upload storage (never deleting outside `UPLOADS_DIR`).
  5. Every create, update, and delete writes a `records_logs` entry referencing the acting `user_id` and parent `ordinance_id`.
- **Validation & Business Rules**:
  - `related_documents` required (1–500 chars) on creation.
  - File required on creation; validated for allowed types (PDF, DOC, DOCX, XLS, XLSX, PNG, JPG/JPEG), magic bytes, and max size 25 MB.
- **Acceptance Criteria**:
  - [ ] Uploading a documentation report links it to the target `ordinance_id`, persists `filepath` and `related_documents`, makes it downloadable on the public portal (if ordinance is active), and writes a `records_logs` entry.
  - [ ] Editing `related_documents` updates the record and logs the change.
  - [ ] Deleting a report removes it from the database and public listing and logs the deletion in `records_logs`.

### FR-09: Backoffice Sponsors Management
- **Actors**: Staff (Create/Read/Update/Toggle Active), Admin (full CRUD including Delete).
- **Entry Condition**: Authenticated user navigates to `/admin/sponsors`.
- **Workflow**:
  1. Paginated, searchable table of `sponsor` records (`sponsor_id`, `sponsor_name`, `title`, `is_active` badge) with Active / Inactive / All filter.
  2. **Create**: Form with `sponsor_name` (required, max 255) and `title` (optional, max 255), `is_active` defaulting to `true`.
  3. **Update**: Edit `sponsor_name`, `title`, or `is_active`.
  4. **Toggle Active/Inactive**: Quick toggle button (`PATCH /api/v1/sponsors/:sponsorId/status`) with immediate feedback.
  5. **Delete (Admin-Only)**: Admin may permanently delete a sponsor record (`DELETE /api/v1/sponsors/:sponsorId`) after confirmation; existing `ordinances.sponsor` text values remain untouched.
- **Validation & Business Rules**:
  - Duplicate `sponsor_name` (case-insensitive trim check) warns/prevents exact duplicates on creation (`409 Conflict`).
  - Staff attempting `DELETE /api/v1/sponsors/:sponsorId` receives `403 Forbidden`.
  - Nullable `is_active` values in legacy production rows are normalized as `is_active !== false` (`true`).
- **Acceptance Criteria**:
  - [ ] Staff can create, edit, search, and toggle `is_active` on sponsors, and active sponsors appear in the Ordinance form sponsor selector.
  - [ ] Inactive sponsors (`is_active = false`) are excluded from the new-ordinance active sponsor picker while remaining visible in `/admin/sponsors`.
  - [ ] Staff receives HTTP `403` when calling `DELETE /api/v1/sponsors/:sponsorId`; Admin succeeds with HTTP `200`/`204`.

### FR-10: Backoffice Audit Trail (`records_logs`)
- **Actors**: Staff (Read + Filter + CSV Export of non-archived logs), Admin (Read + Filter + CSV Export + Soft-Archive via `deleted_at` + View Archived + Restore Archived).
- **Entry Condition**: Authenticated user navigates to `/admin/audit-logs`.
- **Workflow**:
  1. Paginated table showing `timestamp`, actor (`users.username` + full name, or `"System / Deleted User"` if `user_id` is `NULL`), related ordinance (`ordinances.number` + `title`, or `"—"` if `ordinance_id` is `NULL`), and `action`.
  2. Filter by `user_id`, `ordinance_id`, keyword search in `action`, and date range (`dateFrom`, `dateTo`).
  3. **CSV Export**: `GET /api/v1/audit-logs/export` exports filtered audit records as RFC 4180 CSV with CSV-injection sanitization (prefixing formula characters `=`, `+`, `-`, `@`).
  4. **Admin Soft-Archive**: Admin can archive a log entry (`PATCH /api/v1/audit-logs/:id/archive`, setting `deleted_at = NOW()`), toggle "Include Archived Logs", and restore (`PATCH /api/v1/audit-logs/:id/restore`, setting `deleted_at = NULL`). Hard deletion of `records_logs` is NOT exposed.
- **Validation & Business Rules**:
  - Non-admin users MUST NOT see soft-archived logs (`deleted_at IS NOT NULL`) and receive `403 Forbidden` on archive/restore endpoints.
  - Legacy rows with `timestamp = NULL` sort last and display `"Unknown timestamp"`.
- **Acceptance Criteria**:
  - [ ] All ordinance and documentation report mutations appear in `/admin/audit-logs` with accurate actor, ordinance reference, action text, and UTC timestamp.
  - [ ] Filtering by user, ordinance, date range, and action text returns exact matching rows.
  - [ ] Exported CSV escapes cells beginning with `=`, `+`, `-`, `@` to prevent spreadsheet formula injection.
  - [ ] Admin archiving a log sets `deleted_at` (never hard-deletes) and hides it from the default view and from Staff users.

### FR-11: Admin User Management (Admin-Only)
- **Actors**: Admin ONLY.
- **Entry Condition**: Admin navigates to `/admin/users`.
- **Workflow**:
  1. Paginated, searchable table of `users` showing avatar (`user_image`), `username`, full name (`user_firstname`, `user_middlename`, `user_lastname`), `user_office`, `user_email`, and normalized `role` badge.
  2. **Create User**: Admin creates a new account (`username`, `password`, `role` in `["admin", "staff"]`, `user_firstname`, `user_middlename` defaulting to `""`, `user_lastname`, `user_office`, `user_email`, optional `user_image`). Password is hashed with bcrypt (cost >= 12).
  3. **Edit User**: Admin updates user profile fields, `role`, or replaces `user_image` (`PATCH /api/v1/users/:id`).
  4. **Reset Password**: Admin sets a new temporary password (`POST /api/v1/users/:id/reset-password`) hashed with bcrypt.
  5. **Delete User**: Admin deletes a user (`DELETE /api/v1/users/:id`). Because `users` has no soft-delete column and `records_logs.user_id` has `onDelete: NoAction`, deletion runs inside a Prisma `$transaction`:
     - Rejects if target user is the currently authenticated Admin (`400 Bad Request`).
     - Rejects if target user is the last remaining Admin account (`409 Conflict`).
     - Detaches historical `records_logs` rows (`UPDATE records_logs SET user_id = NULL WHERE user_id = :id`) while preserving the audit history, deletes the `users` row, and logs an audit entry by the acting Admin.
- **Validation & Business Rules**:
  - `username` unique (3–50 chars, alphanumeric + `.` `_` `-`). Duplicate returns `409 Conflict`.
  - New/reset passwords MUST be at least 8 characters (max 128) with complexity validation (at least 1 letter and 1 number).
  - Non-null MySQL string columns (`user_middlename`, `user_office`, `user_email`) default cleanly or validate strictly so DB writes never fail.
  - Staff users attempting any `/api/v1/users/*` endpoint receive `403 Forbidden`.
- **Acceptance Criteria**:
  - [ ] Staff receives HTTP `403` on all `/api/v1/users` endpoints and does not see the Users nav item.
  - [ ] Admin can create a user, and the newly created user can immediately log in via `/login`.
  - [ ] Admin cannot delete their own account or demote/delete the last remaining Admin account.
  - [ ] Deleting a user who has existing `records_logs` entries succeeds cleanly without a MySQL FK error (`1451`) and preserves all `records_logs` rows with `user_id = NULL`.
  - [ ] No `/api/v1/users` response ever contains the `password` hash field.

### FR-12: Authenticated Self-Profile Management
- **Actors**: Staff, Admin (own account only).
- **Entry Condition**: Authenticated user navigates to `/admin/profile`.
- **Workflow**:
  1. Displays authenticated user's profile (`username` read-only, `role` read-only, `user_firstname`, `user_middlename`, `user_lastname`, `user_office`, `user_email`, `user_image`).
  2. **Update Profile**: User updates own name, office, email (`PATCH /api/v1/auth/profile`) and optionally uploads/replaces own avatar image (`POST /api/v1/auth/profile/avatar`).
  3. **Change Password**: User provides `currentPassword` and `newPassword` (`POST /api/v1/auth/change-password`). Backend verifies `currentPassword` (supporting `$2y$`/`$2b$`/`$2a$`) and stores the new bcrypt hash.
- **Validation & Business Rules**:
  - `role` and `username` MUST NOT be modifiable via self-profile endpoints (strict Zod schema strips/rejects unexpected fields to prevent privilege escalation).
  - Avatar upload restricted to PNG, JPG/JPEG, WebP up to 5 MB with magic-byte validation.
- **Acceptance Criteria**:
  - [ ] Staff or Admin can update their own profile details and avatar; changes reflect immediately in the header/sidebar.
  - [ ] Sending `role: "admin"` in `PATCH /api/v1/auth/profile` as Staff does NOT elevate the user's role.
  - [ ] Changing password requires valid `currentPassword`; incorrect `currentPassword` returns `400`/`401` without changing the password.

---

## 5. User-Facing Views & Mandatory 4-State UI Matrix

Per `.agents/rules/frontend.md`, **every** user-facing view must explicitly implement `loading`, `empty`, `error`, and `success` states.

| View / Route | `loading` State | `empty` State | `error` State | `success` State |
| --- | --- | --- | --- | --- |
| **Public Ordinances Directory** (`/`, `/ordinances`) | Skeleton hero stats + 6–12 ordinance card/row skeletons matching exact layout height; filter dropdowns disabled with subtle shimmer. | Clear icon + "No ordinances match your search" message + active filter summary + **"Reset Filters"** primary CTA (or "No published ordinances yet" when unfiltered). | Inline alert banner with human-readable message + **"Retry"** button triggering TanStack Query refetch; existing filters preserved. | Paginated ordinances grid/list with number, title, status badge, document type badge, sponsor, date issued, download count, and direct view/download actions. |
| **Public Ordinance Detail** (`/ordinances/:id`) | Structured skeleton for metadata header, 2-column info cards, details body, and attached reports table. | Sections without optional data show clean placeholders (e.g., "No supporting documentation reports attached to this ordinance", "No related ordinances listed"). | Dedicated **404 Not Found** state ("Ordinance not found or no longer available" + "Back to Directory" button) or **5xx Error** card with "Retry" button. | Full ordinance detail view, primary document download/preview CTA (with live download count update), clickable related ordinances, and downloadable reports list. |
| **Login Page** (`/login`) | Submit button enters disabled spinner state ("Signing in..."); inputs locked during submission. | Clean initial form with empty `username` and `password` fields and focus on `username`. | Accessible `role="alert"` inline banner for invalid credentials (`401`) or rate-limit lockout (`429` with retry guidance); field-level Zod validation errors below inputs. | Auth store hydrated, toast confirmation, immediate redirect to intended route or `/admin/dashboard`. |
| **Backoffice Dashboard** (`/admin/dashboard`) | KPI card skeletons (6 cards) + chart container skeletons + recent activity list skeleton. | Charts display zero-baseline empty state ("No portal visits recorded in this period"); recent activity shows "No audit activity recorded yet". | Per-panel error alert with **"Retry"** action so a single widget error does not crash the whole shell. | Populated KPI cards, interactive status/type/traffic charts, top downloaded ordinances table, and recent audit trail links. |
| **Backoffice Ordinances Table** (`/admin/ordinances`) | Table skeleton rows (10 rows) with sticky header and disabled bulk/filter controls. | Active tab: "No ordinances found" + **"New Ordinance"** CTA (or "Clear Filters"). Trash tab: "Trash is empty — no soft-deleted ordinances". | Dismissible error alert above table with **"Retry"** button; failed mutation displays error toast without losing user context. | Sortable/filterable table with Active/Trash tabs, status badges, primary file indicator, report count, and row actions (View, Edit, Soft Delete / Restore). |
| **Ordinance Create / Edit & Reports Manager** (`/admin/ordinances/new`, `/admin/ordinances/:id`) | Form skeleton while fetching existing ordinance, sponsors list, and attached reports; Save button spinner during submit. | Reports sub-panel: "No documentation reports uploaded yet" + **"Upload Report"** CTA. | Field-level Zod error messages + form-level error alert (e.g., upload rejected, network error) preserving unsaved form inputs. | Saved toast feedback, updated file/report links, and navigation or live refresh of attached documentation reports. |
| **Backoffice Sponsors Manager** (`/admin/sponsors`) | Table skeleton rows + toolbar disabled during initial fetch; per-row spinner on Active toggle. | "No sponsors registered yet" + **"Add Sponsor"** CTA (or "No sponsors match your filter" + "Clear Filter"). | Error banner with **"Retry"** button; duplicate sponsor (`409`) shows inline field error on `sponsor_name`. | Searchable/filterable table with Active/Inactive switch, Edit modal/drawer, and Admin-only Delete confirmation modal. |
| **Backoffice Audit Trail** (`/admin/audit-logs`) | Table skeleton rows; Export CSV button shows loading spinner while generating file. | "No audit logs match the selected filters" + **"Reset Filters"** button. | Error alert with **"Retry"** button; export error triggers descriptive toast. | Filterable chronological audit log table, CSV export download, and Admin-only Archive / Restore controls with archived toggle. |
| **Admin User Management** (`/admin/users`) | Table skeleton rows; modal submit button shows spinner on create/edit/reset/delete. | "No users match your search" + **"Clear Search"** button. | Error banner with **"Retry"**; `409 Conflict` (duplicate username or last-admin guard) displayed clearly inside modal. | User table with avatar, role badge, office, email, Create/Edit user dialog, Password Reset dialog, and safeguarded Delete confirmation dialog. |
| **Self-Profile Settings** (`/admin/profile`) | Profile card & form skeletons while hydrating current user; Save / Upload / Change Password buttons display spinner during mutation. | Default initials avatar rendered when `user_image` is null/missing; empty optional `user_middlename` shown cleanly. | Inline validation errors (e.g., incorrect current password, invalid avatar format/size) and retryable load error alert. | Success toast confirmation, updated avatar/name immediately reflected in Topbar/Sidebar, password form cleared after successful update. |

---

## 6. Non-Functional Requirements (`NFR-*`)

| ID | Category | Requirement | Measurable Target |
| --- | --- | --- | --- |
| `NFR-01` | Performance | Public ordinances list and detail APIs must use indexed queries, pagination, and explicit `select` clauses (no N+1 queries). | P95 API response time < 300ms for standard paginated queries under normal load. |
| `NFR-02` | Accessibility | All public and backoffice views must conform to WCAG 2.1 Level AA. | Color contrast >= 4.5:1 (normal text), >= 3:1 (large text/UI); full keyboard navigation, visible focus rings, semantic landmarks, and accessible modals/dialogs via Base UI primitives. |
| `NFR-03` | Responsiveness | Layouts must adapt cleanly across mobile (`375px`), tablet (`768px`), and desktop (`1280px+`) without horizontal page overflow. | Zero horizontal scroll overflow at `375px`, `768px`, and `1440px`; tables use horizontal scroll containers or responsive card stacking on mobile. |
| `NFR-04` | Reliability & Observability | Structured JSON/pino-style request logging (excluding secrets/passwords), centralized Express error handling, and health/readiness endpoints. | `GET /api/v1/health` returns `200` with service status and DB connectivity check; `503` if DB is unreachable. |
| `NFR-05` | Maintainability | Modular feature-based directory structure across `shared`, `server`, and `client`; thin controllers, services for business logic, shared Zod schemas. | `pnpm typecheck`, `pnpm lint`, and `pnpm build` exit with code `0` and zero `any` types. |
| `NFR-06` | Testing | Automated unit tests (services, bcrypt compatibility, role normalization, Zod schemas), API integration tests (RBAC, CRUD, uploads, soft delete), and E2E user journey tests. | All unit, integration, and critical-path E2E tests pass in automated execution before release sign-off. |
| `NFR-07` | Data Integrity | Multi-step operations (ordinance mutation + `records_logs` write; user deletion + `records_logs.user_id = NULL`) must run atomically. | 100% of multi-table write operations wrapped in `prisma.$transaction`. |
| `NFR-08` | Production DB Safety | Zero destructive schema changes against production MySQL. | Zero `DROP TABLE`, `DROP COLUMN`, or column rename operations in any deployment workflow. |

---

## 7. Security Requirements (`SR-*`)

| ID | Domain | Requirement |
| --- | --- | --- |
| `SR-01` | Server-Side Authorization & RBAC | Every `/api/v1/*` backoffice route MUST enforce JWT authentication middleware and server-side RBAC role guards (`requireAuth`, `requireRole("admin")` / `requireRole("admin", "staff")`). Client-side route guards are UX-only and never trusted for security. |
| `SR-02` | Bcrypt Legacy Compatibility | Password verification MUST support existing PHP `$2y$` bcrypt hashes (by normalizing leading `$2y$` prefix to `$2b$` prior to `bcrypt.compare` or using a compatible verifier) alongside Node `$2a$`/`$2b$` hashes. All newly created or updated passwords MUST be hashed with bcrypt (cost >= 12). |
| `SR-03` | Session & Cookie Security | Authentication MUST use signed JWT access tokens (short TTL, e.g., 15 min) and refresh tokens (e.g., 7 days) stored in `HttpOnly`, `SameSite=Lax`, `Secure` (when `NODE_ENV=production`) cookies. Tokens MUST NEVER be stored in `localStorage` or `sessionStorage`. CORS must restrict `origin` to configured `CLIENT_URL` with `credentials: true`. |
| `SR-04` | Trust-Boundary Validation | Every request body, query string, and route parameter MUST be validated via shared Zod v4 schemas before reaching services. Unexpected fields (such as `role` on self-profile updates or `download_count` on ordinance edits) MUST be stripped/rejected. |
| `SR-05` | Rate Limiting & Abuse Protection | Apply tiered rate limiting: strict limit on `POST /api/v1/auth/login` (e.g., 10 attempts / 15 min), moderate limits on `POST /api/v1/public/visits`, file downloads, and write mutations, plus global API throttling. |
| `SR-06` | Safe File Uploads | Validate uploaded files on the server by: (1) strict allowlist of extensions and MIME types, (2) **magic-byte signature inspection** of file buffer/header (never trusting `Content-Type` or extension alone), (3) strict file-size caps (25 MB documents, 5 MB avatars), (4) server-generated sanitized filenames (`uuid + safe ext`) stored outside web/executable roots under configurable `UPLOADS_DIR`. |
| `SR-07` | Path Traversal & Legacy File Defense | When resolving existing production `ordinances.file_path`, `documentation_reports.filepath`, or `users.user_image` values, normalize and resolve paths via `path.resolve(UPLOADS_DIR, normalizedRelativePath)` and **strictly assert** that the resolved path stays inside `path.resolve(UPLOADS_DIR)` (rejecting `..`, null bytes, absolute system paths, and symlink escapes). Serve files via streaming endpoints with `X-Content-Type-Options: nosniff` and safe `Content-Disposition`, NEVER executing uploaded files. |
| `SR-08` | Production DB Non-Destructive Safety | Prisma queries MUST use parameterized ORM calls (or strictly parameterized `$queryRaw` where needed — zero string-concatenated SQL). Deployment workflows MUST prohibit `prisma db push --accept-data-loss` and `prisma migrate reset`. |
| `SR-09` | Secrets & Env Management | All secrets (`DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `UPLOADS_DIR`) MUST be loaded from environment variables and validated at startup by Zod (`server/src/config/env.ts`). Fail fast on missing/weak secrets in production. Never commit `.env` or expose secrets in client bundles, logs, or stack traces. |
| `SR-10` | OWASP Top 10 & Security Headers | Maintain `helmet()`, disable `x-powered-by`, enforce request body size limits, sanitize CSV exports against formula injection, prevent XSS by never using `dangerouslySetInnerHTML` on unescaped user/DB text, and prevent IDOR by verifying `is_deleted = false` on all public endpoints. |
| `SR-11` | Audit Trail Integrity | `records_logs` MUST be append-only for standard operations; hard deletion is prohibited. Only Admins may soft-archive (`deleted_at`) logs, and every ordinance/report/user mutation records an accurate server-derived `user_id` and `timestamp`. |

---

## 8. Production Compatibility Risks & Mitigations

| Risk ID | Production Schema / Environment Quirk | Impact if Unhandled | Mitigation Strategy |
| --- | --- | --- | --- |
| `PCR-01` | Starter repo uses PostgreSQL (`@prisma/adapter-pg`), while production DB is **MySQL**. | Server fails to connect or generates incompatible SQL/types. | Phase 2/3 replaces adapter with Prisma 7 MySQL/MariaDB adapter (`@prisma/adapter-mariadb`) and sets `provider = "mysql"` in `schema.prisma`. |
| `PCR-02` | Production DB contains 5 additional tables (`budget_allocation`, `coverage_scope`, `impact_assessment`, `monitoring_compliance`, `objectives_implementation`) out of scope for v2.0. | Running destructive Prisma sync (`db push` / drop migrations) would destroy live production tables. | Exclude the 5 models from `schema.prisma`, NEVER run `db push` or drop migrations against prod, and document safe `prisma generate` + read-only verification deployment workflow. |
| `PCR-03` | `ordinances.date_issued` and `ordinances.date_effectivity` are `VARCHAR(255)` nullable strings, not `DATE`. | Strict `Date` parsing crashes on legacy formats like `"May 12, 2023"` or `""`. | Keep columns as `String?`; accept/render any legacy string gracefully, extract 4-digit year via regex (`/\b(19|20)\d{2}\b/`) for year filtering, and standardize newly entered dates to `YYYY-MM-DD`. |
| `PCR-04` | `ordinances.download_count` is nullable (`Int?`). | Prisma `{ increment: 1 }` on a `NULL` MySQL column leaves `NULL` in SQL (`NULL + 1 = NULL`)! | Perform `COALESCE(download_count, 0) + 1` via safe parameterized raw update or check-and-set inside transaction so `NULL` increments cleanly to `1`. |
| `PCR-05` | `ordinances.sponsor` is a denormalized `VARCHAR(255)` string (no FK to `sponsor.sponsor_id`). | Forcing a strict FK join drops legacy ordinances whose sponsor text doesn't match `sponsor.sponsor_name`. | Keep `ordinances.sponsor` as string; populate UI combobox from active `sponsor` records while allowing legacy values to display and persist without breaking. |
| `PCR-06` | `records_logs` FKs (`records_logs_ibfk_1` -> `users.id`, `records_logs_ibfk_2` -> `ordinances.id`) use `onDelete: NoAction`. | Hard-deleting a user or ordinance with existing logs triggers MySQL error `1451` (FK violation). | Ordinances ONLY use soft-delete (`is_deleted = true`). User deletion runs inside `$transaction` setting `records_logs.user_id = NULL` first before deleting the `users` row, preserving audit history. |
| `PCR-07` | `records_logs.timestamp` has no `@default(now())` in schema and is nullable. | Inserting logs without explicit `timestamp` stores `NULL`. | Backend audit helper ALWAYS explicitly passes `timestamp: new Date()`; UI/API handles legacy `NULL` timestamps gracefully. |
| `PCR-08` | Existing production `users.password` hashes may be PHP `$2y$` bcrypt strings. | Some Node bcrypt libraries reject `$2y$` prefix, locking out all production users. | Implement centralized `verifyPassword(plain, hash)` utility that normalizes `$2y$` -> `$2b$` before verification; cover with dedicated unit tests. |
| `PCR-09` | `users.role` is nullable `VARCHAR(50)` with legacy casing (`Admin`, `admin`, `Staff`, `staff`, `User`). | Case-sensitive equality check (`role === "admin"`) breaks production logins or grants wrong permissions. | Implement centralized `normalizeRole(rawRole)` mapper (`USER_ROLES.md` §2) applied on every login and auth check; fail closed on `null`/unknown roles. |
| `PCR-10` | `users` non-null columns (`user_middlename`, `user_office`, `user_email`) require string values. | Omitting `user_middlename` in API create request causes MySQL `NOT NULL` error. | Shared Zod DTO defaults `user_middlename` to `""` and enforces non-empty `user_firstname`, `user_lastname`, `user_office`, `user_email`. |
| `PCR-11` | Legacy `file_path` / `filepath` / `user_image` paths may include varied prefixes (e.g., `uploads/file.pdf`, `/uploads/file.pdf`, `ordinances/file.pdf`, or bare `file.pdf`). | Naive path joining causes 404s on legacy files or opens path-traversal vulnerabilities. | Centralize safe `resolveStoredFilePath(storedPath, fallbackSubdirs)` utility that strips known legacy prefixes, rejects traversal sequences, verifies containment inside `UPLOADS_DIR`, and checks legacy fallback subdirectories cleanly. |
| `PCR-12` | `documentation_reports.filepath` uses no underscore while `ordinances.file_path` uses an underscore; `sponsor` PK is `sponsor_id`. | Copy-paste field naming mistakes cause Prisma compile/runtime bugs. | Enforce exact Prisma field mapping in backend repository/service layer and consistent camelCase API DTO contracts in `shared/`. |

---

## 9. Explicit Out of Scope (v2.0)

The following items are **explicitly excluded** from v2.0 and must NOT be implemented unless formally prioritized in a subsequent release:

1. **Five Excluded Relation Models**: `budget_allocation`, `coverage_scope`, `impact_assessment`, `monitoring_compliance`, and `objectives_implementation` (tables remain untouched in production MySQL; no Prisma models, APIs, or UI views in v2.0).
2. **Public User Accounts / Citizen Registration**: Citizens browse and download anonymously; there is no public sign-up, citizen login, bookmarking, or commenting system.
3. **Email / SMTP Notifications & Self-Service Password Reset**: Password resets for locked-out staff are performed by an Administrator via User Management (`FR-11`).
4. **Cloud Object Storage (S3 / GCS / Azure Blob)**: File storage uses the local filesystem (`UPLOADS_DIR`) to preserve compatibility with existing production uploads.
5. **Full-Text OCR / PDF Indexing Engine**: Search queries MySQL text columns (`title`, `number`, `details`, `sponsor`, `related_ordinances`), not extracted binary PDF contents.
6. **Real-Time WebSockets / Collaborative Editing**: Standard REST + TanStack Query invalidation is sufficient.
7. **Multi-Tenancy / Multi-LGU Partitioning**: Single-organization deployment matching the existing production database.
8. **Destructive Database Schema Migrations**: No column renames, type narrowing, or table drops against the production database.
