# CARES — Feature Matrix, API Inventory & Policy Map (`FEATURE_MATRIX.md`)

**Project**: CARES (Legislative & Ordinances Management System + Public Citizen Portal)  
**Companion Documents**: [`REQUIREMENTS.md`](./REQUIREMENTS.md), [`USER_ROLES.md`](./USER_ROLES.md)  

---

## 1. Domain Module Architecture Overview

Every feature is partitioned into cohesive domain modules across the monorepo (`shared/`, `server/src/modules/`, `client/src/features/`):

| Domain Module | Database Table(s) | Backend Module (`server/src/modules/`) | Frontend Feature (`client/src/features/`) | Shared Schemas (`shared/src/schemas/`) |
| --- | --- | --- | --- | --- |
| Public Portal | `ordinances`, `documentation_reports`, `viewers`, `sponsor` | `public/` | `public-portal/` | `public.schema.ts`, `ordinance.schema.ts` |
| Auth & Profile | `users` | `auth/` | `auth/`, `profile/` | `auth.schema.ts`, `user.schema.ts` |
| Dashboard & Analytics | `ordinances`, `documentation_reports`, `sponsor`, `viewers`, `records_logs` | `analytics/` | `dashboard/` | `analytics.schema.ts` |
| Ordinances | `ordinances`, `records_logs` | `ordinances/` | `ordinances/` | `ordinance.schema.ts` |
| Documentation Reports | `documentation_reports`, `ordinances`, `records_logs` | `documentation-reports/` | `ordinances/` (embedded panel) | `documentation-report.schema.ts` |
| Sponsors | `sponsor` | `sponsors/` | `sponsors/` | `sponsor.schema.ts` |
| Audit Trail | `records_logs`, `users`, `ordinances` | `audit-logs/` | `audit-logs/` | `audit-log.schema.ts` |
| User Management | `users`, `records_logs` | `users/` | `users/` | `user.schema.ts` |
| System Health | DB connection (`SELECT 1`) | `health/` | — | `health.schema.ts` |

---

## 2. Comprehensive Feature Matrix

Legend: **Y** = Allowed | **Own** = Own account only | **Active** = Non-deleted (`is_deleted = false`) / Non-archived (`deleted_at IS NULL`) only | **N** = Denied (`401`/`403`)

| Req ID | Module | Feature / Capability | Public Citizen | Staff | Admin | DB Tables | Priority | Verification |
| --- | --- | --- | :---: | :---: | :---: | --- | :---: | --- |
| `FR-01` | Public Portal | Browse, search, filter, sort & paginate active ordinances | Active | Active | Active | `ordinances`, `sponsor` | P0 | Integration + E2E |
| `FR-02` | Public Portal | View active ordinance details & related ordinances | Active | Active | Active | `ordinances`, `documentation_reports` | P0 | Integration + E2E |
| `FR-02` | Public Portal | Preview & download primary ordinance file (`download_count` +1, NULL-safe) | Active | Active | Active | `ordinances` | P0 | Unit + Integration |
| `FR-03` | Public Portal | View & download attached documentation reports of active ordinance | Active | Active | Active | `documentation_reports`, `ordinances` | P0 | Integration |
| `FR-04` | Public Portal | Record public portal visit telemetry (deduplicated & rate-limited) | Y | Y | Y | `viewers` | P1 | Integration |
| `FR-05` | Auth | Login (`$2y$`/`$2b$`/`$2a$` bcrypt), HttpOnly JWT session, refresh, logout | Y (login) | Y | Y | `users` | P0 | Unit + Integration + E2E |
| `FR-06` | Analytics | View executive dashboard KPIs, status/type charts, traffic trends, top downloads | N | Y | Y | `ordinances`, `documentation_reports`, `sponsor`, `viewers`, `records_logs` | P0 | Integration + E2E |
| `FR-07` | Ordinances | List active & soft-deleted (Trash) ordinances with search & filters | N | Y | Y | `ordinances`, `documentation_reports` | P0 | Integration + E2E |
| `FR-07` | Ordinances | Create ordinance with optional primary file upload | N | Y | Y | `ordinances`, `records_logs` | P0 | Integration + E2E |
| `FR-07` | Ordinances | Edit ordinance metadata & replace primary file | N | Y | Y | `ordinances`, `records_logs` | P0 | Integration + E2E |
| `FR-07` | Ordinances | Soft-delete ordinance (`is_deleted = true`) | N | Y | Y | `ordinances`, `records_logs` | P0 | Integration + E2E |
| `FR-07` | Ordinances | Restore soft-deleted ordinance (`is_deleted = false`) | N | Y | Y | `ordinances`, `records_logs` | P0 | Integration + E2E |
| `FR-08` | Doc Reports | List, upload, edit label/replace file, and delete documentation reports per ordinance | N | Y | Y | `documentation_reports`, `ordinances`, `records_logs` | P0 | Integration + E2E |
| `FR-09` | Sponsors | List, search, filter, create, update, and toggle `is_active` on sponsors | N | Y | Y | `sponsor` | P0 | Integration + E2E |
| `FR-09` | Sponsors | Permanently delete sponsor record | N | N | Y | `sponsor` | P1 | Integration |
| `FR-10` | Audit Trail | View, filter, and CSV-export non-archived `records_logs` | N | Active | Y | `records_logs`, `users`, `ordinances` | P0 | Unit + Integration |
| `FR-10` | Audit Trail | Soft-archive (`deleted_at`), view archived, and restore `records_logs` | N | N | Y | `records_logs` | P1 | Integration |
| `FR-11` | Users | List, search, filter, create, edit, reset password, upload avatar, safe delete users | N | N | Y | `users`, `records_logs` | P0 | Integration + E2E |
| `FR-12` | Self-Profile | View/edit own profile fields, upload own avatar, change own password | N | Own | Own | `users` | P0 | Integration + E2E |
| `NFR-04` | Health | Liveness & DB readiness check | Y | Y | Y | MySQL (`SELECT 1`) | P0 | Integration |

---

## 3. REST API Endpoint Inventory (`/api/v1`)

All endpoints return the standardized envelope `{ success: true, data, message?, pagination? }` or `{ success: false, message, errors? }` (except binary file downloads and CSV exports).

### 3.1 Public Portal Endpoints (No Authentication Required)

| Method | Path | Purpose | Rate Limit Tier | Validation |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Service & MySQL DB health probe | Standard | None |
| `GET` | `/api/v1/public/ordinances` | Paginated list of active (`is_deleted = false`) ordinances | Public Read | `publicOrdinancesQuerySchema` |
| `GET` | `/api/v1/public/ordinances/filters` | Distinct `status`, `document_type`, `sponsor`, and `year` facets for active ordinances | Public Read | None |
| `GET` | `/api/v1/public/ordinances/:id` | Single active ordinance detail + attached `documentation_reports` + resolved related links | Public Read | `idParamSchema` |
| `GET` | `/api/v1/public/ordinances/:id/download` | Stream primary ordinance file (`?inline=1` for preview; default attachment increments `download_count`) | Download | `idParamSchema`, `downloadQuerySchema` |
| `GET` | `/api/v1/public/documentation-reports/:id/download` | Stream attached documentation report (only if parent ordinance `is_deleted = false`) | Download | `idParamSchema`, `downloadQuerySchema` |
| `POST` | `/api/v1/public/visits` | Record deduplicated public portal visit in `viewers` | Visit Telemetry | Optional empty body |

### 3.2 Authentication & Self-Profile Endpoints

| Method | Path | Auth / Role | Purpose | Rate Limit Tier |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/auth/login` | Public | Authenticate (`$2y$`/`$2b$`/`$2a$`) & set HttpOnly JWT cookies | **Strict Auth** (10 / 15m) |
| `POST` | `/api/v1/auth/refresh` | Refresh Cookie | Rotate/reissue access token cookie | Auth Refresh |
| `POST` | `/api/v1/auth/logout` | Any Authenticated | Clear auth cookies | Standard |
| `GET` | `/api/v1/auth/me` | `staff`, `admin` | Return sanitized authenticated user profile | Standard |
| `PATCH` | `/api/v1/auth/profile` | `staff`, `admin` | Update own `user_firstname`, `user_middlename`, `user_lastname`, `user_office`, `user_email` | Mutation |
| `POST` | `/api/v1/auth/profile/avatar` | `staff`, `admin` | Upload/replace own `user_image` avatar | Upload |
| `POST` | `/api/v1/auth/change-password` | `staff`, `admin` | Verify `currentPassword` and update own bcrypt hash | **Strict Auth** |
| `GET` | `/api/v1/users/:id/avatar` | `staff`, `admin` | Safely stream a user's avatar image (`user_image`) | Standard |

### 3.3 Backoffice Endpoints (Authenticated Staff & Admin)

| Method | Path | Role Guard | Purpose | Audit Log |
| --- | --- | --- | --- | :---: |
| `GET` | `/api/v1/analytics/dashboard` | `staff`, `admin` | KPI summary, breakdowns, traffic trend (`?range=7d\|30d\|90d\|12m\|all`), top downloads, recent logs | No |
| `GET` | `/api/v1/ordinances` | `staff`, `admin` | Paginated backoffice ordinances (`?deleted=false\|true\|all`, search, filters) | No |
| `GET` | `/api/v1/ordinances/:id` | `staff`, `admin` | Single ordinance detail (including soft-deleted) + `documentation_reports` | No |
| `GET` | `/api/v1/ordinances/:id/file` | `staff`, `admin` | Backoffice preview/download of primary file (does not inflate public `download_count`) | No |
| `POST` | `/api/v1/ordinances` | `staff`, `admin` | Create ordinance (multipart/form-data with optional primary file) | **Yes** |
| `PATCH` | `/api/v1/ordinances/:id` | `staff`, `admin` | Update ordinance metadata and/or replace primary file | **Yes** |
| `DELETE` | `/api/v1/ordinances/:id` | `staff`, `admin` | Soft-delete ordinance (`is_deleted = true`) | **Yes** |
| `POST` | `/api/v1/ordinances/:id/restore` | `staff`, `admin` | Restore soft-deleted ordinance (`is_deleted = false`) | **Yes** |
| `GET` | `/api/v1/ordinances/:ordinanceId/documentation-reports` | `staff`, `admin` | List attached documentation reports for an ordinance | No |
| `POST` | `/api/v1/ordinances/:ordinanceId/documentation-reports` | `staff`, `admin` | Upload supporting documentation report (`related_documents` + file) | **Yes** |
| `PATCH` | `/api/v1/documentation-reports/:id` | `staff`, `admin` | Update `related_documents` and/or replace supporting file | **Yes** |
| `DELETE` | `/api/v1/documentation-reports/:id` | `staff`, `admin` | Delete documentation report row & safely remove managed file | **Yes** |
| `GET` | `/api/v1/documentation-reports/:id/file` | `staff`, `admin` | Backoffice download/preview of supporting file (works even if ordinance is soft-deleted) | No |
| `GET` | `/api/v1/sponsors` | `staff`, `admin` | Paginated/filterable sponsors (`?active=true\|false\|all`, search) | No |
| `POST` | `/api/v1/sponsors` | `staff`, `admin` | Create sponsor (`sponsor_name`, `title`, `is_active`) | Optional |
| `PATCH` | `/api/v1/sponsors/:sponsorId` | `staff`, `admin` | Update sponsor details | Optional |
| `PATCH` | `/api/v1/sponsors/:sponsorId/status` | `staff`, `admin` | Toggle `is_active` boolean | Optional |
| `DELETE` | `/api/v1/sponsors/:sponsorId` | **`admin` only** | Delete sponsor record | Optional |
| `GET` | `/api/v1/audit-logs` | `staff`, `admin` | Paginated `records_logs` (`includeArchived=true` allowed for `admin` only) | No |
| `GET` | `/api/v1/audit-logs/export` | `staff`, `admin` | Export filtered `records_logs` as sanitized CSV | No |
| `PATCH` | `/api/v1/audit-logs/:id/archive` | **`admin` only** | Soft-archive log (`deleted_at = NOW()`) | No |
| `PATCH` | `/api/v1/audit-logs/:id/restore` | **`admin` only** | Restore archived log (`deleted_at = NULL`) | No |
| `GET` | `/api/v1/users` | **`admin` only** | Paginated/searchable users list (excludes `password`) | No |
| `GET` | `/api/v1/users/:id` | **`admin` only** | Single user detail (excludes `password`) | No |
| `POST` | `/api/v1/users` | **`admin` only** | Create user with bcrypt hash & optional avatar | **Yes** |
| `PATCH` | `/api/v1/users/:id` | **`admin` only** | Update user profile, role, or avatar | **Yes** |
| `POST` | `/api/v1/users/:id/reset-password` | **`admin` only** | Admin password reset (bcrypt hash) | **Yes** |
| `DELETE` | `/api/v1/users/:id` | **`admin` only** | Safeguarded user delete (detaches `records_logs.user_id = NULL` in `$transaction`) | **Yes** |

---

## 4. Frontend Route & Layout Inventory

| Route | Layout Shell | Auth Guard | Role Required | Primary View |
| --- | --- | --- | --- | --- |
| `/` | `PublicLayout` | Public | None | Public Ordinances Portal Home & Directory (`FR-01`, `FR-04`) |
| `/ordinances` | `PublicLayout` | Public | None | Public Ordinances Directory (alias/direct link) (`FR-01`) |
| `/ordinances/:id` | `PublicLayout` | Public | None | Public Ordinance Detail & Reports (`FR-02`, `FR-03`) |
| `/login` | `AuthLayout` | Guest-only (redirects if authed) | None | Staff / Admin Sign In (`FR-05`) |
| `/admin` | `BackofficeLayout` | Protected | `staff`, `admin` | Redirects to `/admin/dashboard` |
| `/admin/dashboard` | `BackofficeLayout` | Protected | `staff`, `admin` | Executive Dashboard & Analytics (`FR-06`) |
| `/admin/ordinances` | `BackofficeLayout` | Protected | `staff`, `admin` | Ordinances List (Active & Trash tabs) (`FR-07`) |
| `/admin/ordinances/new` | `BackofficeLayout` | Protected | `staff`, `admin` | Create Ordinance Form (`FR-07`) |
| `/admin/ordinances/:id` | `BackofficeLayout` | Protected | `staff`, `admin` | Edit Ordinance & Documentation Reports Manager (`FR-07`, `FR-08`) |
| `/admin/sponsors` | `BackofficeLayout` | Protected | `staff`, `admin` | Sponsors Management (`FR-09`) |
| `/admin/audit-logs` | `BackofficeLayout` | Protected | `staff`, `admin` | Audit Trail (`records_logs`) Viewer (`FR-10`) |
| `/admin/users` | `BackofficeLayout` | Protected | **`admin` only** | User Management (`FR-11`) |
| `/admin/profile` | `BackofficeLayout` | Protected | `staff`, `admin` | Self-Profile & Password Settings (`FR-12`) |
| `*` | Context-aware | Public | None | Clean 404 Not Found Page |

---

## 5. Audit Trail (`records_logs`) Event Matrix

Every entry written by the backend audit service MUST populate `user_id` (authenticated actor ID), `ordinance_id` (target ordinance ID or `null` for non-ordinance events), `action` (concise descriptive string), `timestamp` (`new Date()`), and `deleted_at` (`null`).

| Event Trigger | `ordinance_id` | Standardized `action` Format | Atomic with Mutation? |
| --- | :---: | --- | :---: |
| Create Ordinance | `<ordinance.id>` | `Created ordinance <number>: <title>` | Yes (`$transaction`) |
| Update Ordinance | `<ordinance.id>` | `Updated ordinance <number>: <changed fields>` | Yes (`$transaction`) |
| Soft-Delete Ordinance | `<ordinance.id>` | `Soft-deleted ordinance <number>: <title>` | Yes (`$transaction`) |
| Restore Ordinance | `<ordinance.id>` | `Restored ordinance <number>: <title>` | Yes (`$transaction`) |
| Upload Documentation Report | `<ordinance.id>` | `Uploaded documentation report "<related_documents>"` | Yes (`$transaction`) |
| Update Documentation Report | `<ordinance.id>` | `Updated documentation report #<reportId> ("<related_documents>")` | Yes (`$transaction`) |
| Delete Documentation Report | `<ordinance.id>` | `Deleted documentation report #<reportId> ("<related_documents>")` | Yes (`$transaction`) |
| Admin Create User | `null` | `Created user account "<username>" (role: <role>)` | Yes (`$transaction`) |
| Admin Update User | `null` | `Updated user account "<username>"` | Yes (`$transaction`) |
| Admin Reset Password | `null` | `Reset password for user "<username>"` | Yes (`$transaction`) |
| Admin Delete User | `null` | `Deleted user account "<username>" (detached prior log references)` | Yes (`$transaction`) |

---

## 6. File Upload & Legacy Storage Policy Matrix

All new files are stored under the configurable `UPLOADS_DIR` root directory (outside `client/` and executable source directories).

| Asset Category | DB Column | Storage Subdir (New Uploads) | Allowed Extensions | Allowed MIME Types | Magic-Byte Verification | Max Size | Legacy Path Resolution |
| --- | --- | --- | --- | --- | --- | :---: | --- |
| Primary Ordinance Document | `ordinances.file_path` | `ordinances/` | `.pdf`, `.doc`, `.docx` | `application/pdf`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | `%PDF-`, OLE2 (`D0 CF 11 E0`), ZIP/OOXML (`50 4B 03 04`) | 25 MB | Resolves exact relative path under `UPLOADS_DIR`, stripping leading `/uploads/` or `uploads/` if present; checks `UPLOADS_DIR/<path>` and `UPLOADS_DIR/ordinances/<basename>` while strictly asserting containment inside `UPLOADS_DIR`. |
| Documentation Report Attachment | `documentation_reports.filepath` | `documentation_reports/` | `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.png`, `.jpg`, `.jpeg` | PDF, Word, Excel, PNG, JPEG | PDF, OLE2, ZIP/OOXML, PNG (`89 50 4E 47`), JPEG (`FF D8 FF`) | 25 MB | Same containment-checked resolution against `UPLOADS_DIR`, checking direct relative path and `UPLOADS_DIR/documentation_reports/` fallback. |
| User Avatar Image | `users.user_image` | `avatars/` | `.png`, `.jpg`, `.jpeg`, `.webp` | `image/png`, `image/jpeg`, `image/webp` | PNG (`89 50 4E 47`), JPEG (`FF D8 FF`), WebP (`RIFF....WEBP`) | 5 MB | Same containment-checked resolution against `UPLOADS_DIR`, checking direct relative path and `UPLOADS_DIR/avatars/` fallback. |

### Universal File Security Rules
1. Filenames generated for new uploads use `<uuid><validated_ext>` — original user-supplied filenames are NEVER used directly as filesystem paths.
2. Files failing extension, MIME, size, or magic-byte checks are immediately rejected with HTTP `400` and never persisted to disk (memory/temp buffer discarded).
3. All file downloads stream through Express endpoints setting `X-Content-Type-Options: nosniff` and sanitized `Content-Disposition`. Static direct execution of the `UPLOADS_DIR` folder is prohibited.
4. Any stored path containing `..`, null bytes (`\0`), or resolving outside `path.resolve(UPLOADS_DIR)` is rejected with `403`/`404` and logged as a security warning.
