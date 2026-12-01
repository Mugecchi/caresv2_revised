# CARES — System Architecture Specification (`ARCHITECTURE.md`)

**Project**: CARES (Legislative & Ordinances Management System + Public Citizen Portal)  
**Version**: 2.0 (Non-Destructive Production Modernization)  
**Phase**: Phase 2 — System Architecture & Technical Design  
**Author**: Lead Software Architect  
**Companion Documents**: [`REQUIREMENTS.md`](./REQUIREMENTS.md), [`FEATURE_MATRIX.md`](./FEATURE_MATRIX.md), [`USER_ROLES.md`](./USER_ROLES.md), [`API_CONTRACTS.md`](./API_CONTRACTS.md), [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md)

---

## 1. Architectural Vision & Guiding Principles

CARES v2.0 is a modular, strict-TypeScript full-stack monorepo (`pnpm` workspaces) designed for **non-destructive drop-in compatibility** with the existing production MySQL database, PHP/Node bcrypt user credentials, and local filesystem document uploads.

### Core Architectural Principles
1. **Strict Layer Separation**: Presentation (React views / Express controllers), Business Logic (backend domain services / frontend hooks & stores), and Data Access (Prisma 7 client / TanStack Query API clients) remain strictly decoupled.
2. **Single Source of Truth (`@repo/shared`)**: All request DTOs, query/param parsers, response contracts, role enums, and constants live in `shared/src/` as Zod v4 schemas with inferred TypeScript types. Zero `any` types across all packages.
3. **Pragmatic Modularity (No Over-Engineering)**: Each domain feature owns its routes, controller, service, mapper, and validators directly without unnecessary repository factories, generic CRUD base classes, or event buses.
4. **Server-Side Authority & Fail-Closed Security**: Authentication, RBAC normalization, soft-delete isolation, file magic-byte validation, path traversal containment, and `records_logs` audit writing are enforced strictly on the backend.
5. **Production MySQL Non-Destructiveness**: Prisma models strictly cover the 6 in-scope tables (`ordinances`, `documentation_reports`, `records_logs`, `sponsor`, `users`, `viewers`) using `provider = "mysql"` and `@prisma/adapter-mariadb`. The 5 out-of-scope production tables remain completely untouched.
6. **Zero Simulation Rule**: Production application code (`server/src/**`, `client/src/**`) contains **zero** mock/fake data or silent fallback stubs. Test isolation is achieved via clean dependency injection (`createApp({ db })`) restricted strictly to test files (`**/tests/**`).

---

## 2. Complete Monorepo Architecture & Directory Layout

```text
caresv2_revised/
├── package.json                          # Workspace scripts (dev, build, lint, typecheck, test)
├── pnpm-workspace.yaml                   # Workspaces: shared, server, client
├── tsconfig.base.json                    # Shared strict TS config (strict, noImplicitAny, noUncheckedIndexedAccess)
├── tsconfig.json                         # Root TypeScript solution references
├── eslint.config.js                      # Flat ESLint 9 + typescript-eslint config
│
├── shared/                               # @repo/shared — Authoritative Zod v4 schemas, types & constants
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts                      # Barrel export of all schemas, types, constants, helpers
│       ├── constants/
│       │   ├── index.ts                  # API_VERSION, HTTP_STATUS, pagination defaults
│       │   ├── roles.ts                  # CANONICAL_ROLES, ROLE_ALIASES, normalizeUserRole()
│       │   └── uploads.ts                # File size limits, allowed MIME/ext tables, upload subdirs
│       └── schemas/
│           ├── api.schema.ts             # ApiSuccess<T>, ApiError, ApiPaginated<T> envelopes
│           ├── pagination.schema.ts      # paginationQuerySchema, paginationMetaSchema, idParamSchema
│           ├── health.schema.ts          # healthResponseSchema (including db connectivity status)
│           ├── auth.schema.ts            # login, profile update, change-password, authUser DTOs
│           ├── ordinance.schema.ts       # Ordinance DTOs, public/backoffice query filters, create/update DTOs
│           ├── documentation-report.schema.ts  # Report DTOs, create/update schemas
│           ├── sponsor.schema.ts         # Sponsor DTOs, query, create/update/toggle schemas
│           ├── audit-log.schema.ts       # AuditLog DTOs, query filters, archive/restore schemas
│           ├── analytics.schema.ts       # Dashboard KPIs, breakdowns, traffic trend, top downloads schemas
│           ├── user.schema.ts            # Admin user DTOs, create/update/reset-password schemas
│           └── public.schema.ts          # Public facets response, visit telemetry, download query schemas
│
├── server/                               # Express 5 + TypeScript + Prisma 7 (MySQL) API Server
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma.config.ts                  # Prisma 7 CLI datasource config (MySQL)
│   ├── .env.example                      # MySQL, JWT, UPLOADS_DIR, PORT, CLIENT_URL template
│   ├── prisma/
│   │   ├── schema.prisma                 # provider = "mysql", 6 exact in-scope production models
│   │   └── seed.ts                       # Idempotent dev/staging seed script (never auto-run in prod)
│   ├── tests/                            # QA-owned unit & API integration tests (Vitest + Supertest)
│   │   ├── helpers/                      # Test DB / Prisma-compatible in-memory test harness & fixtures
│   │   ├── unit/                         # Bcrypt, role normalization, path safety, CSV escaping, Zod tests
│   │   └── integration/                  # Supertest API route, RBAC, upload, soft-delete, transaction tests
│   └── src/
│       ├── server.ts                     # Process entrypoint: env boot, listen(PORT), graceful SIGINT/SIGTERM
│       ├── app.ts                        # createApp(deps) Express factory (middleware, routes, error handler)
│       ├── generated/prisma/             # Prisma 7 generated MySQL client (gitignored / build-generated)
│       ├── config/
│       │   └── env.ts                    # Zod-validated environment config (fails fast on invalid/missing prod secrets)
│       ├── core/
│       │   ├── database/
│       │   │   ├── prisma.ts             # MariaDB adapter + PrismaClient singleton & disconnect helper
│       │   │   └── db-client.ts          # DbClient structural type for clean DI in services & tests
│       │   ├── errors/
│       │   │   └── app-error.ts          # AppError hierarchy (BadRequest, Unauthorized, Forbidden, NotFound, Conflict, etc.)
│       │   ├── logging/
│       │   │   └── logger.ts             # Structured JSON request/app logger with secret redaction
│       │   ├── middleware/
│       │   │   ├── authenticate.ts       # requireAuth (access JWT cookie verification -> req.user)
│       │   │   ├── authorize.ts          # requireRole(...roles) & requireFreshRole(...roles) DB-backed guard
│       │   │   ├── validate.ts           # validateRequest({ params, query, body }) Zod middleware
│       │   │   ├── rate-limit.ts         # Tiered express-rate-limit limiters
│       │   │   ├── upload.ts             # Multer memoryStorage factories (documentUpload, reportUpload, avatarUpload)
│       │   │   ├── origin-guard.ts       # Same-origin/allowlisted Origin check for state-changing cookie requests
│       │   │   ├── request-logger.ts     # Structured HTTP access logging middleware
│       │   │   ├── not-found.ts          # 404 fallback handler
│       │   │   └── error-handler.ts      # Centralized error mapper (AppError, Zod, Multer, Prisma -> ApiError)
│       │   └── utils/
│       │       ├── password.ts           # verifyPassword ($2y$->$2b$ compatible) & hashPassword (cost 12)
│       │       ├── jwt.ts                # signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken
│       │       ├── cookies.ts            # setAuthCookies, clearAuthCookies (cares_access_token / cares_refresh_token)
│       │       ├── file-security.ts      # Magic-byte validator, UUID storage writer, safe unlink, traversal-safe path resolver
│       │       ├── file-stream.ts        # Safe Express file streaming helper (nosniff, sanitized Content-Disposition)
│       │       ├── csv.ts                # RFC 4180 CSV serializer + formula-injection neutralization
│       │       └── audit-writer.ts       # Shared transactional records_logs writer helper
│       ├── routes/
│       │   └── index.ts                  # /api/v1 router mounting all feature module routers
│       └── modules/
│           ├── health/                   # health.routes.ts, health.controller.ts, health.service.ts
│           ├── public/                   # public.routes.ts, public.controller.ts, public.service.ts
│           ├── auth/                     # auth.routes.ts, auth.controller.ts, auth.service.ts
│           ├── analytics/                # analytics.routes.ts, analytics.controller.ts, analytics.service.ts
│           ├── ordinances/               # ordinances.routes.ts, ordinances.controller.ts, ordinances.service.ts, ordinances.mapper.ts
│           ├── documentation-reports/    # documentation-reports.routes.ts, controller, service, mapper
│           ├── sponsors/                 # sponsors.routes.ts, sponsors.controller.ts, sponsors.service.ts, sponsors.mapper.ts
│           ├── audit-logs/               # audit-logs.routes.ts, audit-logs.controller.ts, audit-logs.service.ts, audit-logs.mapper.ts
│           └── users/                    # users.routes.ts, users.controller.ts, users.service.ts, users.mapper.ts
│
└── client/                               # React 19 + Vite 8 + Tailwind CSS v4 + shadcn/ui (Base UI) SPA
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts                    # Configurable dev port (VITE_PORT), /api proxy option, @ alias
    ├── index.html                        # CARES title, metadata, semantic root
    ├── components.json                   # shadcn/ui (style: base-nova) config
    ├── .env.example                      # VITE_API_URL template
    ├── tests/                            # Frontend component & E2E tests (QA-owned)
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── styles/
        │   └── globals.css               # Tailwind CSS v4 @import & semantic CARES design tokens
        ├── lib/
        │   ├── utils.ts                  # cn() class merge utility
        │   ├── api-client.ts             # Axios instance (withCredentials, 401 silent refresh queue, error normalization)
        │   ├── query-keys.ts             # Authoritative TanStack Query key factory
        │   └── formatters.ts             # Date/year display, nullable fallbacks, file size & download count formatters
        ├── stores/
        │   └── auth.store.ts             # Zustand store for authenticated user session & hydration status
        ├── components/
        │   ├── ui/                       # shadcn/ui (Base UI) primitives (Button, Input, Card, Dialog, Table, Badge, Tabs, Select, Sheet, Toast/Sonner, Skeleton, etc.)
        │   ├── feedback/                 # PageSkeleton, TableSkeleton, EmptyState, ErrorAlert, ConfirmDialog, FileUploadDropzone
        │   └── layout/                   # PublicLayout, AuthLayout, BackofficeLayout (Sidebar, Topbar, Breadcrumbs, RoleNav)
        ├── app/
        │   ├── providers/
        │   │   └── index.tsx             # QueryClientProvider, AuthHydrator, Toaster
        │   └── router/
        │       ├── index.tsx             # React Router v7 route definitions (Public, Auth, Protected Backoffice, Admin-only)
        │       └── guards.tsx            # RequireAuth, RequireRole, GuestOnly route guards
        └── features/
            ├── public-portal/            # api/, hooks/, components/, pages/ (DirectoryPage, OrdinanceDetailPage)
            ├── auth/                     # api/, hooks/, components/, pages/ (LoginPage)
            ├── dashboard/                # api/, hooks/, components/, pages/ (DashboardPage)
            ├── ordinances/               # api/, hooks/, components/ (incl. DocumentationReportsPanel), pages/ (OrdinancesListPage, OrdinanceFormPage, OrdinanceDetailEditPage)
            ├── sponsors/                 # api/, hooks/, components/, pages/ (SponsorsPage)
            ├── audit-logs/               # api/, hooks/, components/, pages/ (AuditLogsPage)
            ├── users/                    # api/, hooks/, components/, pages/ (UsersPage)
            └── profile/                  # api/, hooks/, components/, pages/ (ProfilePage)
```

---

## 3. Layer Boundaries & Request/Response Lifecycle

### 3.1 Layer Responsibility Matrix

| Layer | Directory | Allowed Responsibilities | Strictly Prohibited |
| --- | --- | --- | --- |
| **Shared Contracts** | `shared/src/**` | Zod v4 validation schemas, inferred DTO types, canonical role normalizer, upload/HTTP constants. | Runtime I/O, Prisma imports, React/Express dependencies. |
| **Backend Controllers** | `server/src/modules/*/*.controller.ts` | Read validated `req.params`/`req.query`/`req.body`/`req.file`/`req.user`, invoke domain service, set cookies/headers, return `{ success, data, message?, pagination? }` or stream file. | Direct Prisma calls, business rules, password hashing, SQL queries, raw path math. |
| **Backend Services** | `server/src/modules/*/*.service.ts` | Domain rules, transactions (`$transaction`), audit trail writes (`records_logs`), RBAC resource checks, file lifecycle orchestration, DTO mapping via `*.mapper.ts`. | Express `Request`/`Response` coupling (except pure stream descriptors returned to controller). |
| **Backend Data Access** | `server/src/core/database/**` + Prisma calls in services | Typed Prisma 7 queries using explicit `select` clauses, parameterized `$executeRaw`/`$queryRaw` for `COALESCE(download_count, 0) + 1`, MariaDB pool lifecycle. | Dynamic string-interpolated SQL (`$queryRawUnsafe`), returning `users.password` in DTO projections. |
| **Frontend API Clients** | `client/src/features/*/api/*.ts` | Typed Axios calls consuming `@repo/shared` types and endpoints. | Business logic, direct Zustand mutations, UI rendering. |
| **Frontend Hooks & Stores** | `client/src/features/*/hooks/*.ts`, `client/src/stores/*.ts` | TanStack Query `useQuery`/`useMutation`, cache invalidation, URL filter synchronization, auth session store. | Authoritative authorization enforcement, duplicating server-side RBAC/calculations. |
| **Frontend Components & Pages** | `client/src/features/*/components/**`, `pages/**` | Accessible shadcn/ui (Base UI) composition, React Hook Form + Zod client validation, explicit `loading` / `empty` / `error` / `success` UI states. | Direct `axios` calls inside JSX, dynamic Tailwind class interpolation, `dangerouslySetInnerHTML`. |

### 3.2 HTTP Request Processing Pipeline

```mermaid
flowchart TD
    Client["React SPA / HTTP Client"] --> Security["helmet() + disable x-powered-by + CORS allowlist"]
    Security --> Parsers["cookie-parser + express.json(1mb) + request-logger"]
    Parsers --> RateLimit["Tiered express-rate-limit"]
    RateLimit --> OriginCheck["Origin/Referer Guard (state-changing cookie routes)"]
    OriginCheck --> AuthN["requireAuth (cares_access_token JWT verification)"]
    AuthN --> AuthZ["requireRole / requireFreshRole (RBAC + DB verification)"]
    AuthZ --> Upload["Multer memoryStorage (multipart routes only)"]
    Upload --> Validate["validateRequest (Zod v4 params/query/body)"]
    Validate --> Controller["Thin Feature Controller"]
    Controller --> Service["Domain Service (business rules, magic-byte check, $transaction)"]
    Service --> Prisma["Prisma 7 Client (@prisma/adapter-mariadb -> MySQL)"]
    Service --> FS["UPLOADS_DIR Safe File Storage"]
    Prisma --> Response["Standardized Envelope / File Stream / CSV"]
    Controller -. "throws AppError / ZodError / PrismaError" .-> ErrorHandler["Centralized errorHandler Middleware"]
    ErrorHandler --> ErrorJson["{ success: false, message, errors? }"]
```

Note on Express 5 async handling: Express 5 natively forwards rejected promises from `async` route handlers to `errorHandler`, eliminating boilerplate try/catch wrappers while guaranteeing zero unhandled promise rejections.

---

## 4. Authentication, Session Cookies & RBAC Architecture

### 4.1 Password Verification & Legacy PHP Bcrypt Compatibility (`SR-02`, `PCR-08`)
- Utility: `server/src/core/utils/password.ts` using `bcryptjs` (pure JS, zero native build fragility across Linux/Node 26).
- `verifyPassword(plainPassword: string, storedHash: string): Promise<boolean>`:
  1. Rejects empty/malformed hashes immediately (`return false`).
  2. Normalizes PHP `$2y$` prefix to `$2b$` in memory (`storedHash.startsWith("$2y$") ? "$2b$" + storedHash.slice(4) : storedHash`).
  3. Delegates to `bcryptjs.compare(plainPassword, normalizedHash)` (constant-time comparison).
- `hashPassword(plainPassword: string): Promise<string>`:
  - Uses `bcryptjs.hash(plainPassword, 12)` (`$2b$12$...`).
- Login validation does **not** apply the new-password complexity regex to `password` (so existing production accounts with legacy passwords remain able to sign in). Complexity rules (`min 8, max 128, >= 1 letter and >= 1 digit`) apply strictly to user creation, self password change, and admin password reset.

### 4.2 Role Normalization (`USER_ROLES.md` §2)
- Authoritative helper in `shared/src/constants/roles.ts`: `normalizeUserRole(rawRole: string | null | undefined): CanonicalRole | null`.
  - Admin aliases (trimmed, lowercased): `"admin"`, `"administrator"`, `"superadmin"`, `"super_admin"`, `"system admin"` -> `"admin"`.
  - Staff aliases (trimmed, lowercased): `"staff"`, `"user"`, `"encoder"`, `"editor"`, `"clerk"`, `"member"` -> `"staff"`.
  - Anything else (`null`, `""`, unrecognized string) -> `null` (**fail-closed**).
- On login, if `normalizeUserRole(user.role)` returns `null`, reject with `403 Forbidden` (`"Account role is not configured. Contact an administrator."`).
- On write (admin create/update user), only `"admin"` or `"staff"` is accepted and persisted.

### 4.3 Dual-Cookie JWT Session Lifecycle (`SR-03`)

| Cookie Name | Secret Env Var | TTL | `HttpOnly` | `SameSite` | `Secure` | `Path` | Purpose |
| --- | --- | :---: | :---: | :---: | :---: | --- | --- |
| `cares_access_token` | `JWT_ACCESS_SECRET` | `15m` | `true` | `lax` | `NODE_ENV === "production"` | `/api/v1` | Authenticates API requests without DB hit on standard reads. |
| `cares_refresh_token` | `JWT_REFRESH_SECRET` | `7d` | `true` | `lax` | `NODE_ENV === "production"` | `/api/v1/auth` | Silently reissues fresh access + refresh cookies after verifying live DB user & role. |

#### JWT Payload Contract
```ts
export interface AccessTokenPayload {
  sub: number;             // users.id
  username: string;        // users.username
  role: CanonicalRole;     // normalized "admin" | "staff"
  type: "access";
}

export interface RefreshTokenPayload {
  sub: number;             // users.id
  type: "refresh";
}
```
Tokens are signed with `HS256` using distinct minimum-32-character secrets (`JWT_ACCESS_SECRET !== JWT_REFRESH_SECRET`).

#### Silent Refresh & Session Hydration Flow

```mermaid
sequenceDiagram
    participant Browser as React SPA (Axios + Zustand)
    participant API as Express API (/api/v1)
    participant DB as MySQL (users)

    Browser->>API: POST /api/v1/auth/login { username, password }
    API->>DB: SELECT user by username
    API->>API: verifyPassword ($2y$/$2b$/$2a$) + normalizeUserRole
    API-->>Browser: 200 { success: true, data: AuthUser } + Set-Cookie (cares_access_token, cares_refresh_token)

    Note over Browser,API: Subsequent protected API request after 15m access expiry
    Browser->>API: GET /api/v1/ordinances (expired cares_access_token)
    API-->>Browser: 401 Unauthorized
    Browser->>API: POST /api/v1/auth/refresh (sends cares_refresh_token)
    API->>DB: SELECT user by sub -> re-verify existence & normalizeUserRole
    API-->>Browser: 200 { success: true, data: AuthUser } + fresh cookies
    Browser->>API: Retry GET /api/v1/ordinances (single-flight refresh queue)
    API-->>Browser: 200 { success: true, data: [...] }
```

- **Single-Flight Refresh Queue (Client)**: `client/src/lib/api-client.ts` queues concurrent `401` responses behind a single in-flight `POST /api/v1/auth/refresh` promise (skipping retry for `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/me` loops). If refresh fails, it clears the Zustand auth store and redirects protected views to `/login`.
- **CSRF / Cross-Origin Protection**: Because cookies are `SameSite=Lax` and CORS allows only `env.CLIENT_URL` with `credentials: true`, `origin-guard.ts` additionally validates the `Origin` (or fallback `Referer`) header on all state-changing authenticated requests (`POST`, `PATCH`, `PUT`, `DELETE`) whenever an `Origin` header is present, rejecting untrusted origins with `403 Forbidden`.

### 4.4 RBAC Middleware Chain
1. `requireAuth`: Reads `req.cookies.cares_access_token`, verifies signature & `type === "access"`, attaches `req.user = { id, username, role }`. Throws `UnauthorizedError` (`401`) if missing/invalid/expired.
2. `requireRole(...allowedRoles)`: Checks `allowedRoles.includes(req.user.role)`. Throws `ForbiddenError` (`403`) otherwise.
3. `requireFreshRole(...allowedRoles)` (used on sensitive Admin mutations: all `/api/v1/users/*` write routes, `DELETE /api/v1/sponsors/:sponsorId`, and `PATCH /api/v1/audit-logs/:id/archive|restore`): Queries `users` by `req.user.id`, verifies the account still exists, re-normalizes live `users.role`, and enforces `allowedRoles.includes(liveRole)` so demoted or deleted admins lose privileged mutation access immediately (`USER_ROLES.md` §4.2).

---

## 5. Centralized Error Handling (`AppError` Hierarchy)

Located in `server/src/core/errors/app-error.ts` and `server/src/core/middleware/error-handler.ts`.

### 5.1 `AppError` Subclasses
- `AppError(message, statusCode, code?, errors?)` — Base operational error (`isOperational = true`).
- `BadRequestError` (`400`) — Invalid input, self-delete attempt, disallowed file signature.
- `UnauthorizedError` (`401`) — Missing/expired/invalid token, invalid credentials.
- `ForbiddenError` (`403`) — Insufficient role, unconfigured role, forbidden path/origin.
- `NotFoundError` (`404`) — Resource missing, soft-deleted on public route, missing physical file.
- `ConflictError` (`409`) — Duplicate username, duplicate sponsor name, last-admin protection.
- `PayloadTooLargeError` (`413`) — Uploaded file exceeds category size cap.
- `UnsupportedMediaTypeError` (`415`) — Unsupported file MIME type or extension.
- `TooManyRequestsError` (`429`) — Rate limit exceeded.
- `ServiceUnavailableError` (`503`) — Database connectivity failure.

### 5.2 Error Translation in `errorHandler`
1. `AppError` -> returns `error.statusCode` with `{ success: false, message: error.message, errors?: error.errors }`.
2. `ZodError` -> returns `400` with `{ success: false, message: "Validation failed", errors: flattenedFieldErrors }`.
3. `MulterError`:
   - `LIMIT_FILE_SIZE` -> `413` (`"Uploaded file exceeds the maximum allowed size."`)
   - `LIMIT_UNEXPECTED_FILE` / `LIMIT_FILE_COUNT` -> `400` (`"Invalid file upload field or file count."`)
4. Prisma Known Errors (`PrismaClientKnownRequestError`):
   - `P2002` (unique constraint violation) -> `409 Conflict` (`"A record with this unique value already exists."`)
   - `P2025` (record not found) -> `404 Not Found` (`"Requested resource was not found."`)
   - `P2003` (FK constraint failure) -> `409 Conflict` (`"Operation violates a data reference constraint."`)
5. Unknown / unexpected errors -> logged with structured metadata (never including `password`, cookies, or raw secrets), returns `500` with generic `"An unexpected server error occurred."` (`stack` omitted in `production`).

---

## 6. File Upload, Legacy Path Resolution & Download Architecture

### 6.1 Upload Pipeline (`SR-06`)
Every upload route uses Multer `memoryStorage()` with strict per-category `limits.fileSize` so unvalidated bytes are **never** written to disk first:

| Category | Middleware | Subdir | Max Size | Allowed Extensions | Magic-Byte Signatures |
| --- | --- | --- | :---: | --- | --- |
| Primary Ordinance Document | `ordinanceFileUpload` | `ordinances/` | 25 MB | `.pdf`, `.doc`, `.docx` | `%PDF-` (`25 50 44 46 2D`), OLE2 (`D0 CF 11 E0 A1 B1 1A E1`), ZIP/OOXML (`50 4B 03 04`) |
| Documentation Report | `reportFileUpload` | `documentation_reports/` | 25 MB | `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.png`, `.jpg`, `.jpeg` | PDF, OLE2, ZIP/OOXML, PNG (`89 50 4E 47 0D 0A 1A 0A`), JPEG (`FF D8 FF`) |
| User Avatar | `avatarFileUpload` | `avatars/` | 5 MB | `.png`, `.jpg`, `.jpeg`, `.webp` | PNG, JPEG, WebP (`RIFF....WEBP`) |

Validation order inside `file-security.ts`:
1. Verify extension (lowercased `path.extname(originalname)`) is in the category allowlist (`415` if not).
2. Verify reported MIME type is in the category allowlist (`415` if not).
3. Verify byte length <= category cap (`413` if exceeded) and non-empty (`400` if 0 bytes).
4. Inspect buffer magic bytes against expected signature for that extension (e.g., a `.pdf` must start with `%PDF-`; `.docx`/`.xlsx` must start with ZIP `50 4B 03 04`; `.doc`/`.xls` must start with OLE2 `D0 CF 11 E0`). Mismatch rejects with `400 Bad Request` (`"File content does not match its declared file type."`) and writes nothing to disk.
5. Persist to `path.join(UPLOADS_DIR, subdir, `${crypto.randomUUID()}${ext}`)` using `fs.promises.mkdir(..., { recursive: true })` and `fs.promises.writeFile`.
6. Store normalized relative path in DB (e.g., `ordinances/<uuid>.pdf`, `documentation_reports/<uuid>.pdf`, `avatars/<uuid>.png`).
7. **Rollback safety**: If the subsequent Prisma `$transaction` fails, the service unlinks the newly written file in a `catch` cleanup block to prevent orphaned files. When replacing an existing file on `PATCH`, the old managed file is unlinked only **after** the DB transaction commits.

### 6.2 Legacy Path Resolution & Traversal Protection (`SR-07`, `PCR-11`)
Existing production MySQL records may store varied path formats (`uploads/foo.pdf`, `/uploads/foo.pdf`, `ordinances/foo.pdf`, `foo.pdf`, or Windows backslashes `uploads\foo.pdf`).

`resolveStoredFilePath(uploadsDir, storedPath, fallbackSubdirs)`:
1. Reject if `storedPath` is empty, contains null bytes (`\0`), or contains traversal segments (`..`) after normalizing `\` -> `/`.
2. Strip leading `/` and optional legacy leading `uploads/` prefix.
3. Build ordered candidate relative paths: `[cleanedPath, ...fallbackSubdirs.map(dir => path.posix.join(dir, path.posix.basename(cleanedPath)))]`.
4. For each candidate:
   - Compute `rootReal = await fs.promises.realpath(path.resolve(uploadsDir))` (creating `uploadsDir` on startup if missing).
   - Compute `candidateAbs = path.resolve(rootReal, candidate)`.
   - Assert strict prefix containment: `candidateAbs.startsWith(rootReal + path.sep)`.
   - If file exists, verify `realCandidate = await fs.promises.realpath(candidateAbs)` ALSO starts with `rootReal + path.sep` (defeats symlink escapes!) and is a regular file (`stat.isFile()`).
5. If traversal or symlink escape is detected, log a structured security warning (`logger.warn`) and throw `ForbiddenError` (`403`) or `NotFoundError` (`404`) without disclosing filesystem paths.
6. If no candidate exists on disk, throw `NotFoundError("Attached file is currently unavailable.")`.

### 6.3 Streaming Downloads & NULL-Safe `download_count` (`FR-02`, `PCR-04`)
- All file downloads stream via `fs.createReadStream(resolvedPath)` through `file-stream.ts`:
  - Sets `X-Content-Type-Options: nosniff`.
  - Sets `Cache-Control: private, no-store` for backoffice/avatars or `public, max-age=300` for public documents.
  - Sets `Content-Type` derived strictly from the validated file extension allowlist (never `text/html` or executable MIME types).
  - Sets `Content-Disposition`:
    - Default (`inline` omitted or `false`): `attachment; filename="<sanitizedAsciiName>"; filename*=UTF-8''<rfc5987Encoded>`.
    - Preview (`?inline=1` or `?inline=true`): allowed **only** for safe inline types (`application/pdf`, `image/png`, `image/jpeg`, `image/webp`); Office docs (`.doc`, `.docx`, `.xls`, `.xlsx`) always force `attachment`.
- **NULL-Safe `download_count` Increment** (`GET /api/v1/public/ordinances/:id/download` when `inline !== true`):
  - Because `ordinances.download_count` is nullable (`Int?`), standard Prisma `{ increment: 1 }` evaluates `NULL + 1 = NULL` in MySQL.
  - Therefore, after confirming the ordinance is active (`is_deleted = false`) and the physical file resolves on disk, the service executes a strictly parameterized atomic update:
    ```sql
    UPDATE ordinances
    SET download_count = COALESCE(download_count, 0) + 1
    WHERE id = ? AND is_deleted = false
    ```
  - Backoffice preview/download (`GET /api/v1/ordinances/:id/file`) and public `?inline=1` preview do **not** increment `download_count`.

---

## 7. CSV Export & Formula-Injection Escaping (`FR-10`, `SR-10`)

Utility: `server/src/core/utils/csv.ts` used by `GET /api/v1/audit-logs/export`.
- **RFC 4180 Compliance**: Fields containing `,`, `"`, `\n`, or `\r` are wrapped in double quotes with internal quotes doubled (`""`). Output uses `\r\n` line endings and UTF-8 BOM (`\uFEFF`) for clean Excel UTF-8 rendering.
- **CSV Formula-Injection Neutralization**: Any string cell whose value starts with `=`, `+`, `-`, `@`, `\t` (tab), or `\r` (or leading whitespace followed by one of those characters) is prefixed with a single quote `'` before RFC 4180 quoting so Excel/LibreOffice/Google Sheets never execute it as a formula.
- **Export Safeguards**: Respects the same RBAC (`staff` cannot export archived logs) and filter criteria as `GET /api/v1/audit-logs`, capped at a safe upper bound (e.g., 10,000 rows per export) to prevent memory exhaustion.

---

## 8. Rate-Limiting Tiers (`SR-05`)

Configured in `server/src/core/middleware/rate-limit.ts` using `express-rate-limit` (with `standardHeaders: "draft-8"`, `legacyHeaders: false`, and JSON `{ success: false, message: "Too many requests. Please try again later." }` response):

| Tier Name | Window | Max Requests | Key Strategy | Applied Routes |
| --- | :---: | :---: | --- | --- |
| `strictAuthLimiter` | 15 min | 10 | `ip + normalized username` (when present) | `POST /api/v1/auth/login`, `POST /api/v1/auth/change-password` |
| `authRefreshLimiter` | 15 min | 60 | `ip` | `POST /api/v1/auth/refresh` |
| `visitTelemetryLimiter` | 15 min | 30 | `ip` | `POST /api/v1/public/visits` |
| `downloadLimiter` | 15 min | 120 | `ip` | `/api/v1/public/ordinances/:id/download`, `/api/v1/public/documentation-reports/:id/download`, backoffice `/file` routes |
| `uploadMutationLimiter` | 15 min | 60 | `userId \|\| ip` | All `POST`/`PATCH`/`DELETE` routes involving uploads or mutations |
| `publicReadLimiter` | 1 min | 120 | `ip` | `GET /api/v1/public/*` |
| `globalApiLimiter` | 15 min | 1,000 | `ip` | Mounted at `/api/v1` |

*Test environment note*: When `NODE_ENV === "test"`, rate limiters remain active for dedicated rate-limit tests via configurable override or high default bypass header/options injected through `createApp({ disableRateLimit?: boolean })` (strictly test-only factory option, never enabled in `development` or `production`).

---

## 9. Database, Environment & Testing Architecture

### 9.1 Production & Staging Database Connectivity
- **Target**: Production MySQL (`provider = "mysql"` in `server/prisma/schema.prisma`, owned by `database-engineer`).
- **Driver Adapter**: Prisma 7 `@prisma/adapter-mariadb` + `mariadb` driver configured in `server/src/core/database/prisma.ts`.
- **Non-Destructive Operations**:
  - `server/prisma/schema.prisma` models **only** the 6 in-scope tables (`ordinances`, `documentation_reports`, `records_logs`, `sponsor`, `users`, `viewers`), omitting the 5 out-of-scope tables (`budget_allocation`, `coverage_scope`, `impact_assessment`, `monitoring_compliance`, `objectives_implementation`).
  - Production deploys run `prisma generate` only — **never** `prisma db push`, `prisma migrate reset`, or destructive `DROP`/`ALTER` statements.

### 9.2 Dependency Injection Boundary for Clean Testing Without Production Mocks
Because the current local workstation does not have a local `mysqld` daemon installed (and ports `5000`/`5173` are occupied by another host service), the backend separates HTTP wiring from process boot:

1. **Process Entrypoint (`server/src/server.ts`)**:
   - Loads validated `env` (`PORT`, `CLIENT_URL`, `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `UPLOADS_DIR`, `TRUST_PROXY`).
   - Instantiates the real Prisma 7 MySQL client from `server/src/core/database/prisma.ts`.
   - Calls `createApp({ db: prisma, uploadsDir: env.UPLOADS_DIR })` and listens on `env.PORT`.
   - Registers graceful shutdown (`SIGINT`/`SIGTERM`) closing HTTP server and calling `prisma.$disconnect()`.
2. **Application Factory (`server/src/app.ts`)**:
   - Exports `createApp(deps: AppDependencies): Express`, accepting `{ db: DbClient, uploadsDir?: string, rateLimitEnabled?: boolean }`.
   - Every router/controller/service receives `db` (typed as `DbClient`, structurally compatible with `PrismaClient`) via factory construction (`createOrdinancesRouter(db, uploadsDir)`).
   - **Zero Simulation Rule**: `server/src/**` and `client/src/**` contain **zero** fake databases, mock arrays, or fallback data.
3. **Automated Test Execution (`server/tests/**`)**:
   - **Mode A (Real MySQL — CI / Staging / Local MySQL)**: When `TEST_DATABASE_URL` is configured, Vitest + Supertest integration tests run directly against the real MySQL test schema using `prisma` and truncate/seed between test suites.
   - **Mode B (Portable In-Process Harness — Workstations without `mysqld`)**: When `TEST_DATABASE_URL` is absent, `server/tests/helpers/in-memory-db.ts` (located strictly inside `server/tests/`, never imported by `server/src/`) supplies a faithful `DbClient`-typed in-memory relational engine implementing Prisma's model delegates, `where`/`orderBy`/`include`/`select`, `$transaction`, and parameterized `$executeRaw` (`COALESCE(download_count, 0) + 1`, `SELECT 1`) against real temp `UPLOADS_DIR` files on disk. This allows full Vitest + Supertest verification of every route, RBAC guard, Zod validator, `$2y$` bcrypt flow, multipart magic-byte check, path traversal check, CSV escaping, and audit transaction with zero mocks in app code.
4. **Live Browser Visual QA & Local Dev Ports**:
   - `server` respects `PORT` (default `5000`, override e.g. `PORT=5050` when `5000` is occupied) and `CLIENT_URL` (e.g. `http://localhost:5174`).
   - `client/vite.config.ts` respects `VITE_PORT` / `--port` (default `5173`, override e.g. `5174`, `strictPort: false` or env-controlled) and `VITE_API_URL` (e.g. `http://localhost:5050/api/v1`).
   - For full-stack live browser Visual QA when local `mysqld` is unavailable, QA/designers should connect to a local MySQL container (`docker run --rm -e MYSQL_ROOT_PASSWORD=cares -e MYSQL_DATABASE=cares_dev -p 3306:3306 mysql:8`) or an ephemeral MySQL binary seeded via `pnpm --filter server db:seed`.

### 9.3 Environment Variables Contract (`server/src/config/env.ts`)

| Variable | Required | Default (Dev/Test) | Validation & Notes |
| --- | :---: | --- | --- |
| `NODE_ENV` | No | `development` | `z.enum(["development", "production", "test"])` |
| `PORT` | No | `5000` | `z.coerce.number().int().min(1).max(65535)` |
| `CLIENT_URL` | No | `http://localhost:5173` | Valid URL (`z.string().url()`) — exact CORS allowlist origin |
| `DATABASE_URL` | Prod: Yes | — | `mysql://...` connection string (validated to start with `mysql://` or `mariadb://` when present) |
| `JWT_ACCESS_SECRET` | Yes (Prod) | Dev fallback rejected in prod | Min 32 chars in production; must differ from `JWT_REFRESH_SECRET` |
| `JWT_REFRESH_SECRET` | Yes (Prod) | Dev fallback rejected in prod | Min 32 chars in production |
| `JWT_ACCESS_TTL` | No | `15m` | Access JWT expiry |
| `JWT_REFRESH_TTL` | No | `7d` | Refresh JWT expiry |
| `UPLOADS_DIR` | No | `./uploads` | Resolved to absolute path at boot (`path.resolve`) |
| `TRUST_PROXY` | No | `false` | Boolean or hop count (`0`, `1`, `loopback`) for accurate `req.ip` in `viewers` & rate limiters |

---

## 10. Frontend Architecture (`client/`)

### 10.1 Layout Shells & Routing (`React Router v7`)
- **`PublicLayout`**: Civic header (CARES brand mark, Public Directory nav, Staff Sign In link), main content container, footer with transparency notice. Triggers one-time session visit telemetry (`POST /api/v1/public/visits`, guarded via `sessionStorage` key `cares_visit_logged`, silent on error).
- **`AuthLayout`**: Clean centered card layout for `/login` with link back to Public Portal. Wrapped in `GuestOnly` guard (redirects authenticated users to `/admin/dashboard`).
- **`BackofficeLayout`**: Collapsible desktop sidebar + mobile drawer (`Sheet`), top bar with breadcrumb/page title, global quick link to Public Portal, and authenticated user menu (avatar/initials, name, role badge, Profile, Sign Out). Navigation dynamically hides **Users** (`/admin/users`) for `staff` role (UX convenience backed by server `403` enforcement).

### 10.2 State Management Strategy
- **Server State (`TanStack Query v5`)**: Single `QueryClient` with centralized key factory (`client/src/lib/query-keys.ts`). Mutations invalidate affected domain keys (e.g., creating/editing/deleting an ordinance invalidates `ordinances`, `publicOrdinances`, `analytics`, and `auditLogs`).
- **Client Auth State (`Zustand v5`)**: `useAuthStore` holds `{ user: AuthUser | null, status: "idle" | "loading" | "authenticated" | "unauthenticated", setUser, clearAuth }`. Hydrated on boot via `GET /api/v1/auth/me` (never storing tokens in `localStorage`).
- **URL Search State**: Public directory and backoffice list filters (`page`, `limit`, `search`, `status`, `documentType`, `sponsor`, `year`, `sort`, `tab`) live in URL `useSearchParams` so views are bookmarkable and survive refresh.
- **Forms (`React Hook Form v7` + `@hookform/resolvers/zod`)**: All forms validate directly against `@repo/shared` Zod schemas before submission and display field-level errors from both client validation and server `400`/`409` `errors` payloads.

### 10.3 UI, Design System & Mandatory 4-State Coverage
- Built strictly with `shadcn/ui` (Base UI primitives), Tailwind CSS v4 semantic tokens (`client/src/styles/globals.css`), and `lucide-react` icons.
- Zero dynamic Tailwind class construction (use explicit lookup maps for status/role badge classes).
- Every view implements explicit `loading`, `empty`, `error`, and `success` states as specified in `REQUIREMENTS.md` §5.

---

## 11. Key Architectural Decisions & Trade-Offs

| Decision | Chosen Approach | Trade-Off / Mitigation |
| --- | --- | --- |
| **API Field Casing vs. Legacy DB Columns** | Expose clean camelCase DTOs in `@repo/shared` and map to snake_case Prisma columns inside backend `*.mapper.ts`. | Small explicit mapper per module; eliminates `file_path` vs `filepath` and `sponsor_id` bugs across frontend and prevents accidental exposure of `password` or raw server paths. |
| **Prisma 7 MariaDB Adapter for MySQL** | Use `@prisma/adapter-mariadb` + `mariadb` driver (Prisma 7's official MySQL/MariaDB JS driver adapter). | Requires verifying connection URL parsing (`mysql://` -> MariaDB pool config); encapsulated cleanly inside `server/src/core/database/prisma.ts`. |
| **In-Memory Multer Upload Before Magic-Byte Check** | Buffer uploads (<= 25 MB) in memory before validating signatures and writing to `UPLOADS_DIR`. | Slight peak RAM per concurrent upload; mitigated by 25 MB cap + `uploadMutationLimiter` + guarantees malicious payloads never touch disk. |
| **Stateless JWT + Fresh DB Check on Privileged Mutations** | Short 15m access cookies for fast reads + live DB check on refresh & sensitive Admin mutations (`requireFreshRole`). | Zero extra Redis/session table needed (honoring strict 6-table non-destructive schema), while still revoking demoted/deleted Admin privileges immediately. |
| **Raw Parameterized Update for `download_count`** | Execute `UPDATE ordinances SET download_count = COALESCE(download_count, 0) + 1 WHERE id = ? AND is_deleted = false`. | Avoids MySQL `NULL + 1 = NULL` pitfall in Prisma's atomic `increment`; strictly parameterized to prevent SQL injection. |
| **Denormalized `ordinances.sponsor` String** | Keep `ordinances.sponsor` as `VARCHAR(255)` while populating the form combobox from active `sponsor` rows. | Preserves 100% compatibility with legacy production rows and prevents broken joins when a sponsor is deactivated or deleted. |
