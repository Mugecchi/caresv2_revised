---
name: api-development
description: >-
  Builds, documents, and tests modular Express + TypeScript REST APIs with controller/service
  separation, Zod DTO input validation, authentication/RBAC guards, rate limiting, and centralized
  error handling. Use this skill when creating or modifying backend endpoints, services, or middleware.
---

# API Development Skill (`api-development`)

## 1. Purpose
Implement production-ready, strictly typed **Express + TypeScript API endpoints** organized by feature module, complete with Zod request validation, server-side authorization (RBAC), centralized error handling, API documentation, and automated integration tests in compliance with `.agents/rules/backend.md` and `.agents/rules/security.md`.

## 2. When It Should Be Activated
- When building new REST API endpoints or backend feature modules.
- When adding request validation, authentication, RBAC middleware, rate limiting, or file upload handling to existing endpoints.
- When refactoring fat controllers to extract domain logic into testable services.

## 3. Required Inputs
- **API Contracts & Shared Schemas**: Endpoint specifications from `docs/architecture.md` and shared Zod schemas in `src/shared/`.
- **Database Schema / Client**: Prisma models and generated client types from `database-engineer`.
- **Backend & Security Rules**: `.agents/rules/backend.md`, `.agents/rules/security.md`, and `.agents/rules/testing.md`.

## 4. Step-by-Step Execution Instructions

### Step 1: Scaffold the Modular Feature Structure
Create or update the domain feature module under `src/server/modules/<feature>/` (or `backend/src/modules/<feature>/`):
- `<feature>.dto.ts` — Zod schemas for `body`, `query`, and `params` plus inferred TypeScript DTO types.
- `<feature>.service.ts` — Pure business logic, domain rules, and transactional database calls.
- `<feature>.controller.ts` — Thin HTTP handlers that parse validated inputs, invoke the service, and send typed JSON responses.
- `<feature>.routes.ts` — Express router wiring authentication, RBAC, rate-limiting, validation middleware, and async controller handlers.

### Step 2: Implement Strict Validation & Security Middleware
1. Validate every incoming request (`req.body`, `req.query`, `req.params`) against Zod schemas before controller execution; return HTTP `400` with structured field errors on validation failure.
2. Enforce server-side authentication and RBAC authorization on every protected route; return `401` (unauthenticated) or `403` (unauthorized).
3. Apply rate-limiting middleware on authentication, mutation, and expensive endpoints.
4. For file uploads, validate MIME type, file extension, magic bytes, and size limits; sanitize filenames and store outside executable paths.

### Step 3: Implement Service Business Logic & Thin Controllers
1. Write all domain calculations, state transitions, authorization ownership checks, and Prisma transactions inside `<feature>.service.ts`.
2. Ensure `<feature>.controller.ts` contains **zero** business logic or direct Prisma calls.
3. Wrap all async route handlers with an async error wrapper (or Express 5 promise forwarding) so rejected promises pass to the centralized error middleware.

### Step 4: Centralize Error Handling & Document Endpoints
1. Route all errors through a central `AppError` / `errorHandler` middleware that logs internal details safely and returns sanitized client responses (never leaking stack traces, SQL errors, or secrets).
2. Document all created/updated endpoints (method, path, headers, request DTO, response examples, status codes) in `docs/api/<feature>.md` (or `docs/architecture.md`).

### Step 5: Write & Execute API Integration Tests
1. Author integration tests covering:
   - `200`/`201` happy path
   - `400` invalid Zod payload rejection
   - `401`/`403` unauthorized/forbidden access rejection
   - `404` resource not found handling
2. Execute `npx tsc -b` and run the API test suite via `run_command` to verify all endpoints pass.

## 5. Required Outputs
- **Modular Express Feature Files**: `<feature>.dto.ts`, `<feature>.service.ts`, `<feature>.controller.ts`, `<feature>.routes.ts` with zero `any` types.
- **Centralized Error & Security Middleware**: Async wrapper, Zod validator middleware, RBAC guard, and central error handler.
- **API Documentation**: `docs/api/<feature>.md` (or updated API contract section in `docs/architecture.md`).
- **Passing Integration Tests**: Executed test suite verifying happy paths, validation errors, and auth guards.

## 6. Verification Criteria
- [ ] `npx tsc -b` passes with exit code `0` and zero `any` types exist in backend code.
- [ ] Controllers contain no direct ORM calls or business logic branches.
- [ ] Every endpoint validates `body`/`query`/`params` with Zod and enforces server-side auth/RBAC where required.
- [ ] Integration tests have been executed via `run_command` and all pass.

## 7. Common Failure Scenarios
- **Business Logic Leaking into Controllers**: Putting Prisma queries or conditional domain rules inside `req, res` controller functions. *Fix*: Move all domain logic into `<feature>.service.ts`.
- **Unhandled Promise Rejections**: Forgetting to forward async errors to `next(err)`, causing hung requests or server crashes. *Fix*: Use a consistent `asyncHandler` wrapper on all routes.
- **Leaking Internal Errors**: Sending raw `err.message` from Prisma/PostgreSQL to the client in a `500` response. *Fix*: Map operational errors explicitly and return a generic safe message for unexpected `500` errors.
