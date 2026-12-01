# CARES — REST API & Shared Schema Contracts (`API_CONTRACTS.md`)

**Project**: CARES (Legislative & Ordinances Management System + Public Citizen Portal)  
**Base Path**: `/api/v1`  
**Content-Type**: `application/json` (except multipart uploads `multipart/form-data`, binary downloads, and CSV export `text/csv`)  
**Companion Documents**: [`ARCHITECTURE.md`](./ARCHITECTURE.md), [`REQUIREMENTS.md`](./REQUIREMENTS.md), [`FEATURE_MATRIX.md`](./FEATURE_MATRIX.md), [`USER_ROLES.md`](./USER_ROLES.md)

---

## 1. Standard Response & Error Envelopes

All JSON endpoints MUST conform to the shared envelopes exported by `@repo/shared` (`shared/src/schemas/api.schema.ts`).

### 1.1 Success Envelope
```ts
// Non-paginated success
{
  "success": true,
  "data": T,
  "message"?: string
}

// Paginated success
{
  "success": true,
  "data": T[],
  "pagination": {
    "page": number,       // >= 1
    "limit": number,      // >= 1
    "total": number,      // >= 0
    "totalPages": number  // Math.ceil(total / limit), >= 0
  },
  "message"?: string
}
```

### 1.2 Error Envelope
```ts
{
  "success": false,
  "message": string,
  "errors"?: Record<string, string[]> // Field-level Zod validation errors
}
```

### 1.3 Standard HTTP Status Codes

| Code | Meaning | Typical Trigger |
| :---: | --- | --- |
| `200` | OK | Successful `GET`, `PATCH`, `DELETE`, `POST` action, or file stream |
| `201` | Created | Successful resource creation (`POST`) |
| `204` | No Content | Deduplicated visit telemetry (optional) |
| `400` | Bad Request | Zod validation error, invalid ID param, magic-byte mismatch, self-delete guard |
| `401` | Unauthorized | Missing/expired/invalid JWT cookie, wrong login credentials |
| `403` | Forbidden | Insufficient RBAC role, unconfigured legacy role, untrusted Origin, path traversal attempt |
| `404` | Not Found | Missing record, soft-deleted ordinance on public route, missing physical file |
| `409` | Conflict | Duplicate `username`, duplicate `sponsor_name`, last-admin demotion/deletion guard |
| `413` | Payload Too Large | File exceeds 25 MB (documents/reports) or 5 MB (avatars) |
| `415` | Unsupported Media Type | Disallowed file extension or MIME type |
| `429` | Too Many Requests | Rate limit exceeded (`Retry-After` header included) |
| `500` | Internal Server Error | Unhandled operational failure (no stack trace in production) |
| `503` | Service Unavailable | Database readiness check failure (`GET /api/v1/health`) |

---

## 2. Authoritative Prisma-to-API Field Mapping (`PCR-12`)

Backend mappers (`*.mapper.ts`) translate MySQL snake_case Prisma columns to clean camelCase DTO fields, ensuring raw server filesystem paths and password hashes are **never** leaked to clients.

| DB Table | Prisma Column | API DTO Field | Notes |
| --- | --- | --- | --- |
| `ordinances` | `id` | `id` | `number` |
| | `title` | `title` | `string \| null` |
| | `number` | `number` | `string \| null` |
| | `date_issued` | `dateIssued` | `string \| null` |
| | `details` | `details` | `string \| null` |
| | `date_effectivity` | `dateEffectivity` | `string \| null` |
| | `status` | `status` | `string \| null` |
| | `related_ordinances` | `relatedOrdinances` | `string \| null` |
| | `file_path` | `hasFile`, `fileName` | Derived boolean + sanitized basename only (never raw server path) |
| | `document_type` | `documentType` | `string \| null` |
| | `is_deleted` | `isDeleted` | `boolean` (omitted or always `false` in public DTO) |
| | `sponsor` | `sponsor` | `string \| null` |
| | `download_count` | `downloadCount` | `number` (`COALESCE(download_count, 0)`) |
| `documentation_reports` | `id` | `id` | `number` |
| | `ordinance_id` | `ordinanceId` | `number \| null` |
| | `related_documents` | `relatedDocuments` | `string \| null` |
| | `filepath` | `hasFile`, `fileName`, `fileExtension` | Derived safe metadata; no raw path exposed |
| `sponsor` | `sponsor_id` | `sponsorId` | `number` |
| | `sponsor_name` | `sponsorName` | `string` |
| | `is_active` | `isActive` | `boolean` (`row.is_active !== false`) |
| | `title` | `title` | `string \| null` |
| `users` | `id` | `id` | `number` |
| | `username` | `username` | `string` |
| | `password` | *(NEVER EXPOSED)* | Strictly omitted from all DTOs and `select` queries |
| | `role` | `role` | `"admin" \| "staff" \| null` (normalized canonical role) |
| | `user_firstname` | `firstName` | `string` |
| | `user_middlename` | `middleName` | `string` |
| | `user_lastname` | `lastName` | `string` |
| | `user_office` | `office` | `string` |
| | `user_email` | `email` | `string` |
| | `user_image` | `hasAvatar`, `avatarUrl` | `avatarUrl`: `/api/v1/users/:id/avatar` when `user_image` is non-empty, else `null` |
| `records_logs` | `id` | `id` | `number` |
| | `user_id` | `userId` | `number \| null` (+ joined `actor` summary) |
| | `ordinance_id` | `ordinanceId` | `number \| null` (+ joined `ordinance` summary) |
| | `action` | `action` | `string \| null` |
| | `timestamp` | `timestamp` | `string \| null` (ISO-8601 UTC) |
| | `deleted_at` | `deletedAt` | `string \| null` (ISO-8601 UTC) |

---

## 3. Shared `@repo/shared` Schema & Constant Inventory

All files live under `shared/src/` and are re-exported from `shared/src/index.ts`. Zero `any` types permitted.

| File | Exported Constants / Zod Schemas / Inferred Types |
| --- | --- |
| `shared/src/constants/index.ts` | `API_VERSION`, `DEFAULT_PAGE`, `DEFAULT_PAGE_SIZE`, `PUBLIC_DEFAULT_PAGE_SIZE` (`12`), `MAX_PAGE_SIZE` (`100`), `HTTP_STATUS` (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `413`, `415`, `429`, `500`, `503`), `COOKIE_NAMES` (`cares_access_token`, `cares_refresh_token`) |
| `shared/src/constants/roles.ts` | `CANONICAL_ROLES` (`["admin", "staff"]`), `canonicalRoleSchema`, `CanonicalRole`, `normalizeUserRole(raw: string \| null \| undefined): CanonicalRole \| null` |
| `shared/src/constants/uploads.ts` | `UPLOAD_LIMITS` (`ORDINANCE_MAX_BYTES = 25MB`, `REPORT_MAX_BYTES = 25MB`, `AVATAR_MAX_BYTES = 5MB`), `ALLOWED_ORDINANCE_EXTENSIONS`, `ALLOWED_ORDINANCE_MIMES`, `ALLOWED_REPORT_EXTENSIONS`, `ALLOWED_REPORT_MIMES`, `ALLOWED_AVATAR_EXTENSIONS`, `ALLOWED_AVATAR_MIMES`, `INLINE_SAFE_MIMES` |
| `shared/src/schemas/api.schema.ts` | `apiSuccessSchema`, `apiErrorSchema`, `createApiSuccessSchema(dataSchema)`, `createPaginatedResponseSchema(itemSchema)`, `ApiSuccess<T>`, `ApiPaginated<T>`, `ApiError` |
| `shared/src/schemas/pagination.schema.ts` | `paginationQuerySchema`, `paginationMetaSchema`, `idParamSchema` (`{ id: z.coerce.number().int().positive() }`), `ordinanceIdParamSchema` (`{ ordinanceId: ... }`), `sponsorIdParamSchema` (`{ sponsorId: ... }`), `downloadQuerySchema` (`{ inline: z.enum(["0", "1", "true", "false"]).optional() }`) |
| `shared/src/schemas/health.schema.ts` | `healthResponseSchema` (`{ status: "ok" \| "error", database: "connected" \| "disconnected", timestamp: ISO }`), `HealthResponse` |
| `shared/src/schemas/auth.schema.ts` | `loginRequestSchema`, `authUserSchema`, `updateProfileRequestSchema`, `changePasswordRequestSchema`, `passwordPolicySchema`, inferred types (`LoginRequest`, `AuthUser`, `UpdateProfileRequest`, `ChangePasswordRequest`) |
| `shared/src/schemas/public.schema.ts` | `publicOrdinancesQuerySchema`, `publicOrdinanceFacetsSchema`, `relatedOrdinanceLinkSchema`, `publicOrdinanceListItemSchema`, `publicOrdinanceDetailSchema`, `visitRecordResponseSchema` |
| `shared/src/schemas/ordinance.schema.ts` | `ordinanceSortSchema`, `backofficeOrdinancesQuerySchema`, `ordinanceSummarySchema`, `ordinanceDetailSchema`, `createOrdinanceBodySchema`, `updateOrdinanceBodySchema` |
| `shared/src/schemas/documentation-report.schema.ts` | `documentationReportDtoSchema`, `createDocumentationReportBodySchema`, `updateDocumentationReportBodySchema` |
| `shared/src/schemas/sponsor.schema.ts` | `sponsorsQuerySchema`, `sponsorDtoSchema`, `createSponsorBodySchema`, `updateSponsorBodySchema`, `toggleSponsorStatusBodySchema` |
| `shared/src/schemas/audit-log.schema.ts` | `auditLogsQuerySchema`, `auditLogActorSchema`, `auditLogOrdinanceRefSchema`, `auditLogDtoSchema` |
| `shared/src/schemas/analytics.schema.ts` | `analyticsRangeSchema` (`"7d" \| "30d" \| "90d" \| "12m" \| "all"`), `analyticsDashboardQuerySchema`, `analyticsBreakdownItemSchema`, `analyticsTrafficPointSchema`, `analyticsTopOrdinanceSchema`, `analyticsDashboardResponseSchema` |
| `shared/src/schemas/user.schema.ts` | `usersQuerySchema`, `userDtoSchema`, `createUserBodySchema`, `updateUserBodySchema`, `adminResetPasswordBodySchema` |

### Reusable Password Policy (`passwordPolicySchema`)
Applied ONLY on new user creation, self password change, and admin password reset (NOT on login, to preserve legacy production logins):
```ts
export const passwordPolicySchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password must not exceed 128 characters.")
  .regex(/[A-Za-z]/, "Password must contain at least one letter.")
  .regex(/[0-9]/, "Password must contain at least one number.");
```

---

## 4. Complete REST API Endpoint Specifications

### 4.1 System Health (`/api/v1/health`)

#### `GET /api/v1/health`
- **Auth / RBAC**: Public (no auth)
- **Rate Limit**: `globalApiLimiter`
- **Request**: None
- **Responses**:
  - `200 OK`:
    ```json
    {
      "success": true,
      "data": {
        "status": "ok",
        "database": "connected",
        "timestamp": "2026-12-01T02:45:00.000Z"
      }
    }
    ```
  - `503 Service Unavailable`:
    ```json
    {
      "success": false,
      "message": "Database connectivity check failed.",
      "data": {
        "status": "error",
        "database": "disconnected",
        "timestamp": "2026-12-01T02:45:00.000Z"
      }
    }
    ```

---

### 4.2 Public Citizen Portal (`/api/v1/public/*`)

All endpoints strictly isolate active ordinances (`is_deleted = false`). Soft-deleted IDs MUST return `404`.

#### `GET /api/v1/public/ordinances`
- **Auth / RBAC**: Public
- **Rate Limit**: `publicReadLimiter`
- **Query (`publicOrdinancesQuerySchema`)**:
  - `page`: `number` (int >= 1, default `1`)
  - `limit`: `number` (int 1..50, default `12`)
  - `search`: `string` (optional, trimmed, max 200; matches `title`, `number`, `details`, `sponsor`, `related_ordinances`)
  - `status`: `string` (optional, trimmed, max 50)
  - `documentType`: `string` (optional, trimmed, max 50)
  - `sponsor`: `string` (optional, trimmed, max 255)
  - `year`: `string` (optional, regex `/^\d{4}$/`; matches 4-digit year inside `date_issued`)
  - `sort`: `"newest" | "oldest" | "number_asc" | "number_desc" | "most_downloaded"` (default `"newest"`)
- **Responses**:
  - `200 OK`: Paginated array of `PublicOrdinanceListItem`:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": 101,
          "number": "ORD-2025-014",
          "title": "Municipal Waste Segregation Ordinance",
          "documentType": "Ordinance",
          "status": "Approved",
          "sponsor": "Hon. Maria Santos",
          "dateIssued": "2025-03-14",
          "dateEffectivity": "2025-04-01",
          "downloadCount": 42,
          "hasFile": true,
          "fileName": "ord-2025-014.pdf",
          "reportsCount": 2
        }
      ],
      "pagination": { "page": 1, "limit": 12, "total": 1, "totalPages": 1 }
    }
    ```
  - `400`, `429`, `500`

#### `GET /api/v1/public/ordinances/filters`
- **Auth / RBAC**: Public
- **Rate Limit**: `publicReadLimiter`
- **Request**: None
- **Responses**:
  - `200 OK`: Distinct non-empty values extracted exclusively from `ordinances` where `is_deleted = false` (years extracted via `/\b(19|20)\d{2}\b/` sorted descending):
    ```json
    {
      "success": true,
      "data": {
        "statuses": ["Approved", "Enacted", "Pending"],
        "documentTypes": ["Ordinance", "Resolution"],
        "sponsors": ["Hon. Juan Dela Cruz", "Hon. Maria Santos"],
        "years": ["2025", "2024", "2023"]
      }
    }
    ```
  - `429`, `500`

#### `GET /api/v1/public/ordinances/:id`
- **Auth / RBAC**: Public
- **Rate Limit**: `publicReadLimiter`
- **Params (`idParamSchema`)**: `{ id: positive int }`
- **Responses**:
  - `200 OK`: `PublicOrdinanceDetail`:
    ```json
    {
      "success": true,
      "data": {
        "id": 101,
        "number": "ORD-2025-014",
        "title": "Municipal Waste Segregation Ordinance",
        "details": "Full legislative text and summary...",
        "documentType": "Ordinance",
        "status": "Approved",
        "sponsor": "Hon. Maria Santos",
        "dateIssued": "2025-03-14",
        "dateEffectivity": "2025-04-01",
        "relatedOrdinances": "ORD-2022-003, ORD-2023-011",
        "resolvedRelatedOrdinances": [
          { "id": 45, "number": "ORD-2022-003", "title": "Environmental Code Amendment" }
        ],
        "downloadCount": 42,
        "hasFile": true,
        "fileName": "ord-2025-014.pdf",
        "documentationReports": [
          {
            "id": 9,
            "ordinanceId": 101,
            "relatedDocuments": "Committee Hearing Minutes",
            "hasFile": true,
            "fileName": "hearing-minutes.pdf",
            "fileExtension": ".pdf"
          }
        ]
      }
    }
    ```
  - `400` (invalid `:id`), `404` (missing or `is_deleted = true`), `429`, `500`

#### `GET /api/v1/public/ordinances/:id/download`
- **Auth / RBAC**: Public
- **Rate Limit**: `downloadLimiter`
- **Params (`idParamSchema`)**: `{ id: positive int }`
- **Query (`downloadQuerySchema`)**: `{ inline?: "0" | "1" | "true" | "false" }`
- **Behavior**:
  - Verifies ordinance exists with `is_deleted = false` and physical file safely resolves inside `UPLOADS_DIR`.
  - When `inline` is NOT `"1"`/`"true"`, executes NULL-safe `COALESCE(download_count, 0) + 1` increment.
  - Streams binary bytes with `X-Content-Type-Options: nosniff`, allowlisted `Content-Type`, and sanitized `Content-Disposition` (`inline` allowed only for PDF/images; `attachment` otherwise).
- **Responses**: `200 OK` (binary stream), `400`, `403` (traversal detected), `404` (missing/deleted/no file), `429`, `500`

#### `GET /api/v1/public/documentation-reports/:id/download`
- **Auth / RBAC**: Public
- **Rate Limit**: `downloadLimiter`
- **Params (`idParamSchema`)**: `{ id: positive int }`
- **Query (`downloadQuerySchema`)**: `{ inline?: "0" | "1" | "true" | "false" }`
- **Behavior**:
  - Verifies `documentation_reports` row exists, `ordinance_id != null`, and parent `ordinances.is_deleted === false`.
  - Safely resolves `filepath` inside `UPLOADS_DIR` and streams file.
- **Responses**: `200 OK` (binary stream), `400`, `403`, `404`, `429`, `500`

#### `POST /api/v1/public/visits`
- **Auth / RBAC**: Public
- **Rate Limit**: `visitTelemetryLimiter`
- **Body**: Optional empty JSON `{}`
- **Behavior**: Extracts IP (<= 45 chars, respecting `TRUST_PROXY`) and `User-Agent` (truncated to <= 500 chars). Checks if an identical `(ip_address, user_agent)` entry exists within the last 30 minutes; inserts row only if not duplicated.
- **Responses**:
  - `201 Created` (inserted): `{ "success": true, "data": { "recorded": true } }`
  - `200 OK` (deduplicated within 30m): `{ "success": true, "data": { "recorded": false } }`
  - `429`, `500`

---

### 4.3 Authentication & Self-Profile (`/api/v1/auth/*`)

#### `POST /api/v1/auth/login`
- **Auth / RBAC**: Public
- **Rate Limit**: `strictAuthLimiter` (10 req / 15 min)
- **Body (`loginRequestSchema`)**:
  ```ts
  {
    username: z.string().trim().min(1, "Username is required").max(50),
    password: z.string().min(1, "Password is required").max(128)
  }
  ```
- **Behavior**: Looks up `users` by `username`, verifies `$2y$`/`$2b$`/`$2a$` bcrypt hash, normalizes `role` (rejects `null` role with `403`), sets `cares_access_token` + `cares_refresh_token` `HttpOnly` cookies.
- **Responses**:
  - `200 OK`:
    ```json
    {
      "success": true,
      "message": "Signed in successfully.",
      "data": {
        "id": 1,
        "username": "jdelacruz",
        "role": "admin",
        "firstName": "Juan",
        "middleName": "M.",
        "lastName": "Dela Cruz",
        "office": "Sangguniang Bayan",
        "email": "juan@lgu.gov.ph",
        "hasAvatar": true,
        "avatarUrl": "/api/v1/users/1/avatar"
      }
    }
    ```
  - `400` (validation), `401` (`"Invalid username or password."`), `403` (unconfigured role), `429`, `500`

#### `POST /api/v1/auth/refresh`
- **Auth / RBAC**: Valid `cares_refresh_token` cookie
- **Rate Limit**: `authRefreshLimiter`
- **Request**: None (reads cookie)
- **Behavior**: Verifies refresh JWT, loads live `users` row from MySQL, re-checks `normalizeUserRole`, rotates both `cares_access_token` and `cares_refresh_token` cookies.
- **Responses**: `200 OK` (`{ success: true, data: AuthUser }`), `401` (clears cookies), `403` (role invalidated; clears cookies), `429`, `500`

#### `POST /api/v1/auth/logout`
- **Auth / RBAC**: Public / Any authenticated (idempotent)
- **Rate Limit**: `globalApiLimiter`
- **Behavior**: Clears `cares_access_token` and `cares_refresh_token` cookies with matching `Path`/`SameSite`/`Secure` flags.
- **Responses**: `200 OK` (`{ "success": true, "message": "Signed out successfully.", "data": null }`)

#### `GET /api/v1/auth/me`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")`
- **Rate Limit**: `globalApiLimiter`
- **Behavior**: Loads fresh sanitized profile from `users` for `req.user.id` (never returns `password`).
- **Responses**: `200 OK` (`{ success: true, data: AuthUser }`), `401`, `403`, `500`

#### `PATCH /api/v1/auth/profile`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")` + `originGuard`
- **Rate Limit**: `uploadMutationLimiter`
- **Body (`updateProfileRequestSchema` — strict object; unknown keys such as `role` or `username` rejected)**:
  ```ts
  z.object({
    firstName: z.string().trim().min(1).max(250),
    middleName: z.string().trim().max(250).default(""),
    lastName: z.string().trim().min(1).max(250),
    office: z.string().trim().min(1).max(250),
    email: z.string().trim().email().max(250)
  }).strict()
  ```
- **Responses**: `200 OK` (`{ success: true, message: "Profile updated.", data: AuthUser }`), `400`, `401`, `403`, `429`, `500`

#### `POST /api/v1/auth/profile/avatar`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")` + `originGuard`
- **Rate Limit**: `uploadMutationLimiter`
- **Content-Type**: `multipart/form-data`
- **Upload Field**: `avatar` (single file, required, PNG/JPG/JPEG/WebP, max 5 MB, magic-byte verified)
- **Responses**: `200 OK` (`{ success: true, message: "Avatar updated.", data: AuthUser }`), `400`, `401`, `403`, `413`, `415`, `429`, `500`

#### `POST /api/v1/auth/change-password`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")` + `originGuard`
- **Rate Limit**: `strictAuthLimiter`
- **Body (`changePasswordRequestSchema`)**:
  ```ts
  z.object({
    currentPassword: z.string().min(1, "Current password is required").max(128),
    newPassword: passwordPolicySchema
  }).refine((d) => d.currentPassword !== d.newPassword, {
    message: "New password must differ from current password.",
    path: ["newPassword"]
  })
  ```
- **Responses**: `200 OK` (`{ success: true, message: "Password updated successfully.", data: null }`), `400` (wrong current password or validation), `401`, `403`, `429`, `500`

---

### 4.4 Backoffice Dashboard & Analytics (`/api/v1/analytics/*`)

#### `GET /api/v1/analytics/dashboard`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")`
- **Rate Limit**: `globalApiLimiter`
- **Query (`analyticsDashboardQuerySchema`)**: `{ range: z.enum(["7d", "30d", "90d", "12m", "all"]).default("30d") }`
- **Responses**:
  - `200 OK`:
    ```json
    {
      "success": true,
      "data": {
        "range": "30d",
        "kpis": {
          "activeOrdinances": 148,
          "deletedOrdinances": 6,
          "totalDownloads": 3290,
          "totalDocumentationReports": 215,
          "activeSponsors": 14,
          "totalVisits": 9412,
          "periodVisits": 824
        },
        "byStatus": [{ "label": "Approved", "count": 120 }],
        "byDocumentType": [{ "label": "Ordinance", "count": 110 }],
        "visitorTrend": [{ "date": "2026-11-02", "visits": 28 }],
        "topDownloadedOrdinances": [
          {
            "id": 101,
            "number": "ORD-2025-014",
            "title": "Municipal Waste Segregation Ordinance",
            "documentType": "Ordinance",
            "status": "Approved",
            "downloadCount": 412
          }
        ],
        "recentActivity": [
          {
            "id": 502,
            "action": "Updated ordinance ORD-2025-014: status, details",
            "timestamp": "2026-12-01T01:12:00.000Z",
            "actorName": "Juan Dela Cruz",
            "actorUsername": "jdelacruz",
            "ordinanceId": 101,
            "ordinanceNumber": "ORD-2025-014"
          }
        ]
      }
    }
    ```
  - `400`, `401`, `403`, `429`, `500`

---

### 4.5 Backoffice Ordinances Management (`/api/v1/ordinances/*`)

#### `GET /api/v1/ordinances`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")`
- **Rate Limit**: `globalApiLimiter`
- **Query (`backofficeOrdinancesQuerySchema`)**:
  - `page` (int >= 1, default `1`), `limit` (int 1..100, default `10`)
  - `search` (optional, max 200)
  - `deleted`: `"false" | "true" | "all"` (default `"false"`)
  - `status`, `documentType`, `sponsor`, `year` (optional)
  - `sort`: `"newest" | "oldest" | "number_asc" | "number_desc" | "most_downloaded"` (default `"newest"`)
- **Responses**: `200 OK` (Paginated `OrdinanceSummary[]` including `isDeleted`, `hasFile`, `fileName`, `reportsCount`, `downloadCount`), `400`, `401`, `403`, `500`

#### `GET /api/v1/ordinances/:id`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")`
- **Params (`idParamSchema`)**: `{ id }`
- **Behavior**: Returns full ordinance detail **including soft-deleted records** + attached `documentationReports[]`.
- **Responses**: `200 OK` (`{ success: true, data: OrdinanceDetail }`), `400`, `401`, `403`, `404`, `500`

#### `GET /api/v1/ordinances/:id/file`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")`
- **Rate Limit**: `downloadLimiter`
- **Params (`idParamSchema`)**: `{ id }`, **Query (`downloadQuerySchema`)**: `{ inline? }`
- **Behavior**: Streams primary ordinance file (works for both active and soft-deleted ordinances) **without** incrementing `download_count`.
- **Responses**: `200 OK` (binary stream), `400`, `401`, `403`, `404`, `500`

#### `POST /api/v1/ordinances`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")` + `originGuard`
- **Rate Limit**: `uploadMutationLimiter`
- **Content-Type**: `multipart/form-data` (or `application/json` when no file is uploaded)
- **Fields (`createOrdinanceBodySchema`) + Optional File (`file`)**:
  - `title`: `string` (required, trimmed, 1..1000)
  - `number`: `string` (required, trimmed, 1..50)
  - `documentType`: `string` (required, trimmed, 1..50)
  - `status`: `string` (required, trimmed, 1..50)
  - `dateIssued`: `string | null` (optional, trimmed, max 255)
  - `dateEffectivity`: `string | null` (optional, trimmed, max 255)
  - `sponsor`: `string | null` (optional, trimmed, max 255)
  - `relatedOrdinances`: `string | null` (optional, trimmed, max 5000)
  - `details`: `string | null` (optional, trimmed, max 20000)
  - `file`: optional primary document (`.pdf`, `.doc`, `.docx`, max 25 MB, magic-byte verified)
- **Behavior**: Runs inside Prisma `$transaction`: creates `ordinances` (`is_deleted = false`, `download_count = 0`) + writes `records_logs` (`Created ordinance <number>: <title>`). Unlinks uploaded file if transaction fails.
- **Responses**: `201 Created` (`{ success: true, message: "Ordinance created.", data: OrdinanceDetail }`), `400`, `401`, `403`, `413`, `415`, `429`, `500`

#### `PATCH /api/v1/ordinances/:id`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")` + `originGuard`
- **Rate Limit**: `uploadMutationLimiter`
- **Content-Type**: `multipart/form-data` or `application/json`
- **Params (`idParamSchema`)**: `{ id }`
- **Fields (`updateOrdinanceBodySchema`)**: All metadata fields from `createOrdinanceBodySchema` as `.optional()` plus optional `removeFile?: "true" | "false" | boolean` (strict schema rejects `downloadCount` and `isDeleted`), plus optional replacement `file` (`.pdf`, `.doc`, `.docx`, max 25 MB).
- **Behavior**: Updates metadata/file inside Prisma `$transaction` and writes `records_logs` listing changed fields. Old managed file unlinked after commit.
- **Responses**: `200 OK` (`{ success: true, message: "Ordinance updated.", data: OrdinanceDetail }`), `400`, `401`, `403`, `404`, `413`, `415`, `429`, `500`

#### `DELETE /api/v1/ordinances/:id`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")` + `originGuard`
- **Rate Limit**: `uploadMutationLimiter`
- **Params (`idParamSchema`)**: `{ id }`
- **Behavior**: Soft-deletes ordinance (`is_deleted = true`) inside `$transaction` and writes `records_logs` (`Soft-deleted ordinance <number>: <title>`). Never hard-deletes.
- **Responses**: `200 OK` (`{ success: true, message: "Ordinance moved to Trash.", data: { id, isDeleted: true } }`), `400`, `401`, `403`, `404`, `429`, `500`

#### `POST /api/v1/ordinances/:id/restore`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")` + `originGuard`
- **Rate Limit**: `uploadMutationLimiter`
- **Params (`idParamSchema`)**: `{ id }`
- **Behavior**: Restores soft-deleted ordinance (`is_deleted = false`) inside `$transaction` and writes `records_logs` (`Restored ordinance <number>: <title>`).
- **Responses**: `200 OK` (`{ success: true, message: "Ordinance restored.", data: { id, isDeleted: false } }`), `400`, `401`, `403`, `404`, `429`, `500`

---

### 4.6 Backoffice Documentation Reports (`/api/v1/ordinances/:ordinanceId/documentation-reports` & `/api/v1/documentation-reports/*`)

#### `GET /api/v1/ordinances/:ordinanceId/documentation-reports`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")`
- **Params (`ordinanceIdParamSchema`)**: `{ ordinanceId }`
- **Responses**: `200 OK` (`{ success: true, data: DocumentationReportDto[] }`), `400`, `401`, `403`, `404` (parent ordinance missing), `500`

#### `POST /api/v1/ordinances/:ordinanceId/documentation-reports`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")` + `originGuard`
- **Rate Limit**: `uploadMutationLimiter`
- **Content-Type**: `multipart/form-data`
- **Params (`ordinanceIdParamSchema`)**: `{ ordinanceId }`
- **Fields**:
  - `relatedDocuments`: `string` (required, trimmed, 1..500)
  - `file`: required supporting file (`.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.png`, `.jpg`, `.jpeg`, max 25 MB, magic-byte verified)
- **Behavior**: Verifies parent ordinance exists, saves file in `UPLOADS_DIR/documentation_reports/`, inserts `documentation_reports` + `records_logs` in `$transaction`.
- **Responses**: `201 Created` (`{ success: true, message: "Documentation report uploaded.", data: DocumentationReportDto }`), `400`, `401`, `403`, `404`, `413`, `415`, `429`, `500`

#### `PATCH /api/v1/documentation-reports/:id`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")` + `originGuard`
- **Rate Limit**: `uploadMutationLimiter`
- **Content-Type**: `multipart/form-data` or `application/json`
- **Params (`idParamSchema`)**: `{ id }`
- **Fields**: `relatedDocuments` (optional, 1..500), optional replacement `file` (same report rules). At least one of `relatedDocuments` or `file` must be provided.
- **Behavior**: Updates row and writes `records_logs` in `$transaction`; unlinks old managed file after commit.
- **Responses**: `200 OK` (`{ success: true, message: "Documentation report updated.", data: DocumentationReportDto }`), `400`, `401`, `403`, `404`, `413`, `415`, `429`, `500`

#### `DELETE /api/v1/documentation-reports/:id`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")` + `originGuard`
- **Rate Limit**: `uploadMutationLimiter`
- **Params (`idParamSchema`)**: `{ id }`
- **Behavior**: Deletes `documentation_reports` row + writes `records_logs` in `$transaction`; safely unlinks managed file inside `UPLOADS_DIR` after commit.
- **Responses**: `200 OK` (`{ success: true, message: "Documentation report deleted.", data: { id } }`), `400`, `401`, `403`, `404`, `429`, `500`

#### `GET /api/v1/documentation-reports/:id/file`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")`
- **Rate Limit**: `downloadLimiter`
- **Params (`idParamSchema`)**: `{ id }`, **Query (`downloadQuerySchema`)**: `{ inline? }`
- **Behavior**: Streams report file regardless of parent ordinance soft-delete status.
- **Responses**: `200 OK` (binary stream), `400`, `401`, `403`, `404`, `500`

---

### 4.7 Backoffice Sponsors Management (`/api/v1/sponsors/*`)

#### `GET /api/v1/sponsors`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")`
- **Query (`sponsorsQuerySchema`)**:
  - `page` (default `1`), `limit` (1..100, default `20`), `search` (optional, max 200)
  - `active`: `"true" | "false" | "all"` (default `"all"`)
- **Responses**: `200 OK` (Paginated `SponsorDto[]`: `{ sponsorId, sponsorName, title, isActive }`), `400`, `401`, `403`, `500`

#### `POST /api/v1/sponsors`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")` + `originGuard`
- **Rate Limit**: `uploadMutationLimiter`
- **Body (`createSponsorBodySchema`)**:
  ```ts
  {
    sponsorName: z.string().trim().min(1).max(255),
    title: z.string().trim().max(255).nullable().optional(),
    isActive: z.boolean().default(true)
  }
  ```
- **Behavior**: Checks case-insensitive trimmed duplicate `sponsor_name` (`409 Conflict` with field error `{ sponsorName: ["A sponsor with this name already exists."] }`).
- **Responses**: `201 Created` (`{ success: true, message: "Sponsor created.", data: SponsorDto }`), `400`, `401`, `403`, `409`, `429`, `500`

#### `PATCH /api/v1/sponsors/:sponsorId`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")` + `originGuard`
- **Rate Limit**: `uploadMutationLimiter`
- **Params (`sponsorIdParamSchema`)**: `{ sponsorId }`
- **Body (`updateSponsorBodySchema`)**: Partial `{ sponsorName?, title?, isActive? }` (rejects duplicate name on other rows with `409`).
- **Responses**: `200 OK` (`{ success: true, message: "Sponsor updated.", data: SponsorDto }`), `400`, `401`, `403`, `404`, `409`, `429`, `500`

#### `PATCH /api/v1/sponsors/:sponsorId/status`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")` + `originGuard`
- **Rate Limit**: `uploadMutationLimiter`
- **Params (`sponsorIdParamSchema`)**: `{ sponsorId }`
- **Body (`toggleSponsorStatusBodySchema`)**: `{ isActive: z.boolean() }`
- **Responses**: `200 OK` (`{ success: true, message: "Sponsor status updated.", data: SponsorDto }`), `400`, `401`, `403`, `404`, `429`, `500`

#### `DELETE /api/v1/sponsors/:sponsorId`
- **Auth / RBAC**: `requireAuth`, `requireFreshRole("admin")` + `originGuard` (**Admin ONLY**)
- **Rate Limit**: `uploadMutationLimiter`
- **Params (`sponsorIdParamSchema`)**: `{ sponsorId }`
- **Behavior**: Deletes `sponsor` row; leaves `ordinances.sponsor` string columns untouched.
- **Responses**: `200 OK` (`{ success: true, message: "Sponsor deleted.", data: { sponsorId } }`), `400`, `401`, `403` (Staff), `404`, `429`, `500`

---

### 4.8 Backoffice Audit Trail (`/api/v1/audit-logs/*`)

#### `GET /api/v1/audit-logs`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")`
- **Query (`auditLogsQuerySchema`)**:
  - `page` (default `1`), `limit` (1..100, default `20`)
  - `search` (optional, max 200; matches `action`)
  - `userId`: positive int (optional)
  - `ordinanceId`: positive int (optional)
  - `dateFrom`: `YYYY-MM-DD` or ISO datetime (optional)
  - `dateTo`: `YYYY-MM-DD` or ISO datetime (optional)
  - `includeArchived`: `"true" | "false"` (default `"false"`; if `"true"` and `req.user.role !== "admin"`, returns `403 Forbidden`)
- **Ordering**: Non-null timestamps descending, legacy `NULL` timestamps sorted last (`id DESC` tiebreaker).
- **Responses**:
  - `200 OK`: Paginated `AuditLogDto[]`:
    ```json
    {
      "success": true,
      "data": [
        {
          "id": 502,
          "userId": 1,
          "actor": { "id": 1, "username": "jdelacruz", "fullName": "Juan M. Dela Cruz" },
          "ordinanceId": 101,
          "ordinance": { "id": 101, "number": "ORD-2025-014", "title": "Municipal Waste Segregation Ordinance" },
          "action": "Updated ordinance ORD-2025-014: status",
          "timestamp": "2026-12-01T01:12:00.000Z",
          "deletedAt": null
        }
      ],
      "pagination": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
    }
    ```
  - `400`, `401`, `403`, `500`

#### `GET /api/v1/audit-logs/export`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")`
- **Rate Limit**: `downloadLimiter`
- **Query**: Same filter fields as `GET /api/v1/audit-logs` (excluding `page`/`limit`; `includeArchived=true` rejected with `403` for `staff`).
- **Response Headers**:
  - `Content-Type: text/csv; charset=utf-8`
  - `Content-Disposition: attachment; filename="cares-audit-logs-YYYY-MM-DD.csv"`
  - `X-Content-Type-Options: nosniff`
- **Columns**: `ID,Timestamp,Actor Username,Actor Name,Ordinance ID,Ordinance Number,Ordinance Title,Action,Archived At`
- **Security**: Every cell passes through `escapeCsvCell()` neutralizing leading `=`, `+`, `-`, `@`, `\t`, `\r`.
- **Responses**: `200 OK` (CSV stream), `400`, `401`, `403`, `429`, `500`

#### `PATCH /api/v1/audit-logs/:id/archive`
- **Auth / RBAC**: `requireAuth`, `requireFreshRole("admin")` + `originGuard` (**Admin ONLY**)
- **Params (`idParamSchema`)**: `{ id }`
- **Behavior**: Sets `deleted_at = new Date()` on `records_logs` row (never hard-deletes).
- **Responses**: `200 OK` (`{ success: true, message: "Audit log archived.", data: AuditLogDto }`), `400`, `401`, `403`, `404`, `500`

#### `PATCH /api/v1/audit-logs/:id/restore`
- **Auth / RBAC**: `requireAuth`, `requireFreshRole("admin")` + `originGuard` (**Admin ONLY**)
- **Params (`idParamSchema`)**: `{ id }`
- **Behavior**: Sets `deleted_at = null` on `records_logs` row.
- **Responses**: `200 OK` (`{ success: true, message: "Audit log restored.", data: AuditLogDto }`), `400`, `401`, `403`, `404`, `500`

---

### 4.9 User Management & Avatars (`/api/v1/users/*`)

#### `GET /api/v1/users/:id/avatar`
- **Auth / RBAC**: `requireAuth`, `requireRole("staff", "admin")`
- **Rate Limit**: `downloadLimiter`
- **Params (`idParamSchema`)**: `{ id }`
- **Behavior**: Safely resolves `users.user_image` inside `UPLOADS_DIR` (`avatars/` fallback) and streams image bytes with `X-Content-Type-Options: nosniff`.
- **Responses**: `200 OK` (image stream), `400`, `401`, `403`, `404`, `500`

#### `GET /api/v1/users`
- **Auth / RBAC**: `requireAuth`, `requireRole("admin")` (**Admin ONLY**)
- **Query (`usersQuerySchema`)**: `page` (default `1`), `limit` (1..100, default `20`), `search` (optional; matches `username`, `user_firstname`, `user_lastname`, `user_email`, `user_office`), `role` (`"admin" | "staff" | "all"`, default `"all"`).
- **Responses**: `200 OK` (Paginated `UserDto[]`, strictly excluding `password`), `400`, `401`, `403`, `500`

#### `GET /api/v1/users/:id`
- **Auth / RBAC**: `requireAuth`, `requireRole("admin")` (**Admin ONLY**)
- **Params (`idParamSchema`)**: `{ id }`
- **Responses**: `200 OK` (`{ success: true, data: UserDto }`, strictly excluding `password`), `400`, `401`, `403`, `404`, `500`

#### `POST /api/v1/users`
- **Auth / RBAC**: `requireAuth`, `requireFreshRole("admin")` + `originGuard` (**Admin ONLY**)
- **Rate Limit**: `uploadMutationLimiter`
- **Content-Type**: `multipart/form-data` or `application/json`
- **Fields (`createUserBodySchema`) + Optional `avatar` file (PNG/JPG/JPEG/WebP, max 5 MB)**:
  ```ts
  {
    username: z.string().trim().min(3).max(50).regex(/^[a-zA-Z0-9._-]+$/),
    password: passwordPolicySchema,
    role: z.enum(["admin", "staff"]),
    firstName: z.string().trim().min(1).max(250),
    middleName: z.string().trim().max(250).default(""),
    lastName: z.string().trim().min(1).max(250),
    office: z.string().trim().min(1).max(250),
    email: z.string().trim().email().max(250)
  }
  ```
- **Behavior**: Hashes password (bcrypt cost 12), creates `users` row + writes `records_logs` (`Created user account "<username>" (role: <role>)`) inside `$transaction`. Duplicate `username` returns `409 Conflict`.
- **Responses**: `201 Created` (`{ success: true, message: "User account created.", data: UserDto }`), `400`, `401`, `403`, `409`, `413`, `415`, `429`, `500`

#### `PATCH /api/v1/users/:id`
- **Auth / RBAC**: `requireAuth`, `requireFreshRole("admin")` + `originGuard` (**Admin ONLY**)
- **Rate Limit**: `uploadMutationLimiter`
- **Content-Type**: `multipart/form-data` or `application/json`
- **Params (`idParamSchema`)**: `{ id }`
- **Fields (`updateUserBodySchema`)**: Partial `{ username?, role?, firstName?, middleName?, lastName?, office?, email?, removeAvatar? }` + optional replacement `avatar` file.
- **Safeguards**:
  - Rejects if Admin attempts to demote themselves from `admin` -> `staff` (`400 Bad Request`).
  - Rejects if demoting the target user would leave 0 active `admin` accounts (`409 Conflict`).
  - Duplicate `username` returns `409 Conflict`.
- **Behavior**: Updates `users` row + writes `records_logs` (`Updated user account "<username>"`) in `$transaction`.
- **Responses**: `200 OK` (`{ success: true, message: "User account updated.", data: UserDto }`), `400`, `401`, `403`, `404`, `409`, `413`, `415`, `429`, `500`

#### `POST /api/v1/users/:id/reset-password`
- **Auth / RBAC**: `requireAuth`, `requireFreshRole("admin")` + `originGuard` (**Admin ONLY**)
- **Rate Limit**: `uploadMutationLimiter`
- **Params (`idParamSchema`)**: `{ id }`
- **Body (`adminResetPasswordBodySchema`)**: `{ newPassword: passwordPolicySchema }`
- **Behavior**: Hashes new password (bcrypt cost 12), updates `users.password` + writes `records_logs` (`Reset password for user "<username>"`) in `$transaction`.
- **Responses**: `200 OK` (`{ success: true, message: "User password has been reset.", data: { id } }`), `400`, `401`, `403`, `404`, `429`, `500`

#### `DELETE /api/v1/users/:id`
- **Auth / RBAC**: `requireAuth`, `requireFreshRole("admin")` + `originGuard` (**Admin ONLY**)
- **Rate Limit**: `uploadMutationLimiter`
- **Params (`idParamSchema`)**: `{ id }`
- **Safeguards & Transaction (`FR-11`, `PCR-06`)**:
  1. Rejects if `targetId === req.user.id` (`400 Bad Request`: `"You cannot delete your own account."`).
  2. Rejects if target user's normalized role is `"admin"` and count of users normalizing to `"admin"` <= 1 (`409 Conflict`: `"Cannot delete the last remaining administrator account."`).
  3. Inside Prisma `$transaction`:
     - `UPDATE records_logs SET user_id = NULL WHERE user_id = :targetId` (prevents MySQL FK error `1451` while preserving audit history).
     - `DELETE FROM users WHERE id = :targetId`.
     - Insert `records_logs` entry by acting Admin (`Deleted user account "<username>" (detached prior log references)`).
  4. After commit, safely unlinks old managed avatar file inside `UPLOADS_DIR/avatars/` if present.
- **Responses**: `200 OK` (`{ success: true, message: "User account deleted.", data: { id } }`), `400`, `401`, `403`, `404`, `409`, `429`, `500`
