---
name: feature-development
description: >-
  Implements complete end-to-end feature functionality across shared Zod contracts, database,
  Express backend APIs, and React + TypeScript frontend views with full loading, empty, error, and
  success states. Use this skill when building or extending a user-facing feature end to end.
---

# Feature Development Skill (`feature-development`)

## 1. Purpose
Deliver a **complete, production-ready end-to-end feature**—spanning shared TypeScript/Zod schemas, database persistence, Express service/controller endpoints, and React UI components (`loading`, `empty`, `error`, `success` states)—with zero `TODO` placeholders, zero `any` types, and verified compiler, test, and build checks.

## 2. When It Should Be Activated
- When implementing a new user-facing feature or vertical slice from start to finish.
- When extending an existing feature across multiple layers (data model, API, state management, and UI).

## 3. Required Inputs
- **Requirements & Architecture Specs**: `docs/requirements.md`, `docs/architecture.md`, and `docs/design-system.md` (or clear feature requirements).
- **Workspace Rules**: All rules in `.agents/rules/` (`architecture.md`, `frontend.md`, `backend.md`, `database.md`, `design-system.md`, `security.md`, `testing.md`).

## 4. Step-by-Step Execution Instructions

### Step 1: Shared Contracts & Validation Schemas (`src/shared/`)
1. Define or update shared Zod validation schemas and TypeScript interfaces in `src/shared/` so data contracts are identical across layers.
2. Verify zero `any` types are introduced.

### Step 2: Data Layer & Persistence (if applicable)
1. If the feature requires database changes, update `prisma/schema.prisma` (or delegate to `database-engineer` with non-overlapping file ownership), ensuring explicit relations, indexes, and `prisma.$transaction` for multi-step writes.
2. Validate the schema with `npx prisma validate`.

### Step 3: Backend Service, Controller & Route Layer (if applicable)
1. Implement business logic in `<feature>.service.ts` and thin HTTP handlers in `<feature>.controller.ts` (or delegate to `backend-engineer`).
2. Wire Zod DTO validation, authentication/RBAC checks, rate limiting, and centralized error forwarding on every route.

### Step 4: Frontend React + TypeScript Implementation (`src/features/<feature>/`)
1. Organize feature files cleanly (components, hooks, API client, store, types).
2. Wire **React Router v7** routes, **TanStack Query** (`useQuery` / `useMutation` with cache invalidation) for server state, **Zustand** for appropriate client state, and **React Hook Form + Zod** for forms.
3. Build the UI with **shadcn/ui (Base UI)**, **Tailwind CSS v4** (using complete, static class names only), and **Lucide icons** following `docs/design-system.md`.
4. Implement all 4 mandatory UI states for every data view and mutation:
   - **Loading**: Skeleton or spinner state while queries/mutations are in flight.
   - **Empty**: Actionable empty state when lists or records are empty.
   - **Error**: User-friendly error state with retry capability when a request fails.
   - **Success**: Complete interactive view with feedback on mutations.

### Step 5: Automated Tests & Build Verification
1. Write unit tests for new business logic/utilities and integration/component tests for the feature flow.
2. Run type checking (`npx tsc -b`), linting (`npm run lint`), tests, and production build (`npm run build`) via `run_command`. Fix all reported issues before finishing.

## 5. Required Outputs
- **Shared Contracts**: Strict TypeScript types and Zod schemas in `src/shared/`.
- **Backend & Data Implementation** (when full-stack): Validated Prisma models, transactional service methods, and Zod-validated Express endpoints.
- **Frontend Feature Module**: Complete React components, hooks, forms, and state management handling `loading`, `empty`, `error`, and `success` states.
- **Automated Tests & Clean Build**: Passing unit/integration tests and clean `tsc -b`, `eslint`, and `vite build` output.

## 6. Verification Criteria
- [ ] `npx tsc -b`, `npm run lint`, and `npm run build` all exit with code `0`.
- [ ] Zero `any` types, zero dynamically constructed Tailwind class names, and zero `TODO` / mock placeholder stubs exist in the implemented files.
- [ ] All 4 UI states (`loading`, `empty`, `error`, `success`) are implemented and reachable.
- [ ] Unit/integration tests for the feature have been executed via `run_command` and pass.

## 7. Common Failure Scenarios
- **Leaving Mock Fallbacks or `TODO` Placeholders**: Shipping hardcoded dummy arrays or `// TODO: wire API` comments in a feature marked complete. *Fix*: Wire the real service/data flow completely before marking done.
- **Missing Mutation Error & Loading Feedback**: Submitting a form without disabling the submit button during pending state or showing server validation errors. *Fix*: Bind React Hook Form + TanStack Query `isPending` and `error` states to the UI.
- **Dynamic Tailwind ClassInterpolation**: Writing ``className={`bg-${color}-500`}`` which fails to generate CSS in Tailwind v4. *Fix*: Use a static record mapping variant keys to full class strings.
