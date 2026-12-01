# CARES — User Roles, RBAC & Trust Boundaries (`USER_ROLES.md`)

**Project**: CARES (Legislative & Ordinances Management System + Public Citizen Portal)  
**Companion Documents**: [`REQUIREMENTS.md`](./REQUIREMENTS.md), [`FEATURE_MATRIX.md`](./FEATURE_MATRIX.md)  

---

## 1. Actor & Persona Definitions

| Actor | Canonical Runtime Role | Authentication Required | Primary Responsibilities |
| --- | --- | :---: | --- |
| **Public Citizen** | `public` (anonymous) | No | Discovers, searches, filters, reads, and downloads active published ordinances (`is_deleted = false`) and their attached documentation reports. |
| **Legislative Staff / Encoder** | `staff` | Yes (`users` table) | Manages daily legislative records: views analytics dashboard, creates/edits/soft-deletes/restores ordinances, uploads/manages documentation reports, creates/updates/toggles sponsors, views/exports active audit logs, and manages own profile & password. |
| **System Administrator** | `admin` | Yes (`users` table) | Holds all `staff` permissions plus exclusive administrative controls: manages user accounts (create, edit, role assignment, password reset, safeguarded deletion), permanently deletes sponsors, and soft-archives/restores `records_logs` entries. |

---

## 2. Production Role Normalization Specification (`users.role`)

Because the existing production MySQL `users.role` column is a nullable `VARCHAR(50)` containing legacy casing and synonyms (e.g., `"Admin"`, `"admin"`, `"Staff"`, `"staff"`, `"User"`), the backend MUST normalize roles centrally via a single authoritative helper (`normalizeUserRole(rawRole: string | null): CanonicalRole | null`) used during authentication and authorization.

### 2.1 Normalization Mapping Table

| Raw `users.role` Value (trimmed, case-insensitive) | Normalized Canonical Role | Access Outcome |
| --- | :---: | --- |
| `"admin"`, `"administrator"`, `"superadmin"`, `"super_admin"`, `"system admin"` | `admin` | Full Backoffice + Admin privileges |
| `"staff"`, `"user"`, `"encoder"`, `"editor"`, `"clerk"`, `"member"` | `staff` | Standard Backoffice privileges (no User Management, no Audit Archive, no Sponsor Delete) |
| `null`, `""`, or any unrecognized string | `null` (Invalid) | **Fail-Closed**: Login rejected with `403 Forbidden` ("Account role is not configured. Contact an administrator.") and protected requests denied. |

### 2.2 Write-Side Standardization
- When an Administrator creates or updates a user in v2.0, the API accepts only canonical enum values `z.enum(["admin", "staff"])` and persists lowercase `"admin"` or `"staff"` into `users.role`.
- Existing production users with `"Admin"`, `"Staff"`, or `"User"` continue working without requiring a bulk DB update.

---

## 3. Granular RBAC Permission Matrix

Enforcement occurs **strictly on the server** via Express middleware (`requireAuth`, `requireRole(...)`) and service-layer checks.

| Resource | Action | Public Citizen | Staff (`staff`) | Admin (`admin`) | Server Guard & Conditions |
| --- | --- | :---: | :---: | :---: | --- |
| **Ordinances** | List / Search active (`is_deleted = false`) | Allow | Allow | Allow | Public route hard-filters `is_deleted: false` |
| | View active detail & related ordinances | Allow | Allow | Allow | Public route returns `404` if `is_deleted: true` |
| | Download active primary file (+1 `download_count`) | Allow | Allow | Allow | Public route verifies `is_deleted: false`; NULL-safe increment |
| | List soft-deleted ordinances (Trash tab) | Deny (`401`) | Allow | Allow | `requireAuth`, `requireRole("staff", "admin")` |
| | Create ordinance + upload primary file | Deny (`401`) | Allow | Allow | `requireAuth`, `requireRole("staff", "admin")` + audit log |
| | Edit ordinance metadata / replace file | Deny (`401`) | Allow | Allow | `requireAuth`, `requireRole("staff", "admin")` + audit log |
| | Soft-delete (`is_deleted = true`) / Restore (`false`) | Deny (`401`) | Allow | Allow | `requireAuth`, `requireRole("staff", "admin")` + audit log |
| | Hard-delete ordinance | **Denied** | **Denied** | **Denied** | Not exposed (preserves `records_logs` FK integrity) |
| **Documentation Reports** | List / Download for active ordinance | Allow | Allow | Allow | Public route verifies parent `ordinances.is_deleted = false` |
| | Upload / Edit / Delete report on ordinance | Deny (`401`) | Allow | Allow | `requireAuth`, `requireRole("staff", "admin")` + audit log |
| | Download report of soft-deleted ordinance | Deny (`404`) | Allow (Backoffice) | Allow (Backoffice) | Backoffice route requires auth; public returns `404` |
| **Sponsors** | Read active sponsor names (as public filter facet) | Allow (facet only) | Allow | Allow | Public gets distinct active ordinance sponsor strings |
| | List / Search / Create / Update / Toggle `is_active` | Deny (`401`) | Allow | Allow | `requireAuth`, `requireRole("staff", "admin")` |
| | Permanently delete sponsor record | Deny (`401`) | Deny (`403`) | Allow | `requireAuth`, `requireRole("admin")` |
| **Viewers & Analytics** | Record public visit (`POST /public/visits`) | Allow | Allow | Allow | Rate-limited + 30m IP/UA deduplication |
| | View executive dashboard & traffic analytics | Deny (`401`) | Allow | Allow | `requireAuth`, `requireRole("staff", "admin")` |
| **Audit Trail (`records_logs`)** | List, filter & CSV-export non-archived logs | Deny (`401`) | Allow | Allow | Staff query forces `deleted_at: null` |
| | View soft-archived logs (`deleted_at IS NOT NULL`) | Deny (`401`) | Deny (`403`) | Allow | `requireAuth`, `requireRole("admin")` |
| | Soft-archive (`deleted_at`) / Restore log | Deny (`401`) | Deny (`403`) | Allow | `requireAuth`, `requireRole("admin")` |
| | Hard-delete audit log | **Denied** | **Denied** | **Denied** | Prohibited for compliance & audit integrity |
| **Users** | List / View / Create / Edit / Reset Password / Delete | Deny (`401`) | Deny (`403`) | Allow | `requireAuth`, `requireRole("admin")`; cannot delete self or last admin |
| **Self-Profile** | View / Edit own name, office, email, avatar | Deny (`401`) | Allow (Own) | Allow (Own) | Actor ID derived strictly from verified JWT; `role` & `username` immutable |
| | Change own password | Deny (`401`) | Allow (Own) | Allow (Own) | Requires verified `currentPassword` |

---

## 4. Trust Boundaries & Server-Side Enforcement Rules

1. **Identity Derivation**: Authenticated actor identity (`req.user.id`, `req.user.role`, `req.user.username`) is ALWAYS derived from the verified server-side JWT cookie — NEVER from request body fields (`user_id`, `role`) or custom headers.
2. **Fresh Role Verification on Sensitive Mutations**: On token refresh and sensitive admin endpoints (user creation/deletion/role change, audit archive), the server verifies that the user still exists in MySQL and checks their current normalized `users.role` in the database so demoted or deleted admins lose privileges immediately rather than waiting for token expiry.
3. **Self-Lockout & Last-Admin Safeguards**:
   - An Admin CANNOT delete their own user account (`targetId === req.user.id` -> `400 Bad Request`).
   - An Admin CANNOT demote themselves or delete/demote the last remaining user whose normalized role is `admin` (`409 Conflict`).
4. **Public Isolation of Soft-Deleted Data**:
   - Every public query touching `ordinances` or `documentation_reports` MUST enforce `is_deleted = false` inside the repository/service layer (never controlled by a client query parameter).
   - Direct ID access to a soft-deleted ordinance or any of its files on `/api/v1/public/*` returns `404 Not Found` (identical to a non-existent ID, preventing existence oracle leaks).
5. **Privilege Escalation Prevention**:
   - Self-profile update (`PATCH /api/v1/auth/profile`) uses a dedicated Zod DTO containing ONLY `{ user_firstname, user_middlename, user_lastname, user_office, user_email }`. Supplying `role`, `id`, `username`, or `password` is ignored/rejected.

---

## 5. Authentication & Credential Compatibility Rules

### 5.1 Bcrypt Verification (`$2y$` / `$2b$` / `$2a$`)
- Existing production accounts created by PHP (`password_hash(..., PASSWORD_BCRYPT)`) store hashes prefixed with `$2y$`.
- Node bcrypt implementations (`bcryptjs` / `bcrypt`) natively compare `$2a$` and `$2b$` hashes; `$2y$` is cryptographically identical to `$2b$` for UTF-8 passwords.
- Verification flow:
  1. If stored hash starts with `$2y$`, transform prefix to `$2b$` in memory (`hash.replace(/^\$2y\$/, "$2b$")`) before calling `bcrypt.compare(plainPassword, normalizedHash)`.
  2. Never persist plaintext passwords or log candidate passwords.
  3. On password creation, self-change, or admin reset, hash using bcrypt with cost factor `12` (`$2b$12$...`).
  4. On login, do NOT enforce the new password complexity regex against existing legacy passwords (so existing users with shorter legacy passwords can still sign in and update their password). Enforce minimum length (8–128 chars) + letter & digit rule only on new/changed/reset passwords.

### 5.2 Session Cookie & CSRF Controls
- **Access Cookie (`cares_access_token`)**: `HttpOnly: true`, `SameSite: "lax"`, `Secure: env.NODE_ENV === "production"`, `Path: "/api/v1"`, TTL `15m`.
- **Refresh Cookie (`cares_refresh_token`)**: `HttpOnly: true`, `SameSite: "lax"`, `Secure: env.NODE_ENV === "production"`, `Path: "/api/v1/auth"`, TTL `7d`.
- **Origin / CORS Defense**: Strict CORS allowlist matching `env.CLIENT_URL` with `credentials: true`; state-changing requests reject cross-origin `Origin` headers outside the allowlist.

---

## 6. Security Edge Cases & Abuse Scenarios

| Scenario | Expected System Behavior |
| --- | --- |
| Public user guesses ID of a soft-deleted ordinance (`/api/v1/public/ordinances/42` or `/download`) | Returns HTTP `404 Not Found`; file is not streamed and `download_count` is not incremented. |
| Public user attempts to download a `documentation_reports` row whose parent ordinance is soft-deleted | Server joins parent `ordinances` record, detects `is_deleted = true`, and returns HTTP `404 Not Found`. |
| Staff user calls `GET /api/v1/users` or `DELETE /api/v1/sponsors/5` or `PATCH /api/v1/audit-logs/9/archive` via curl/Postman | Server RBAC middleware rejects with HTTP `403 Forbidden`. |
| Staff user sends `includeArchived=true` to `GET /api/v1/audit-logs` | Server ignores/rejects (`403 Forbidden`) for non-admin roles and never exposes rows where `deleted_at IS NOT NULL`. |
| Staff user injects `"role": "admin"` in `PATCH /api/v1/auth/profile` | Zod DTO rejects/strips `role`; database `users.role` remains unchanged. |
| Admin attempts to delete a user who previously created/edited ordinances (`records_logs` FK `onDelete: NoAction`) | Inside `$transaction`, server sets `records_logs.user_id = NULL` for that user, deletes the `users` row, and inserts an admin audit log; returns `200` with zero MySQL FK errors. |
| Legacy DB row has `file_path = "../../etc/passwd"` or attacker attempts path traversal | `resolveStoredFilePath` detects escape outside `UPLOADS_DIR`, logs a security warning, and returns `403`/`404`. |
| Brute-force credential stuffing against `POST /api/v1/auth/login` | Rate limiter triggers HTTP `429 Too Many Requests` with `Retry-After` header after threshold is exceeded. |
