---
name: architecture-planning
description: >-
  Produces modular feature-based architecture specifications, module decomposition, shared
  TypeScript/Zod contracts, API specifications, and multi-agent file ownership plans. Use this
  skill after project discovery and before database, backend, or frontend implementation begins.
---

# Architecture Planning Skill (`architecture-planning`)

## 1. Purpose
Translate approved product requirements into an executable **Architecture & Module Specification** (`docs/architecture.md` or `docs/architecture/<feature>.md`) plus shared TypeScript types and Zod validation schemas (`src/shared/`). This enforces separation of presentation, business logic, and data access while preventing concurrent file-edit conflicts across agents.

## 2. When It Should Be Activated
- Immediately after `project-discovery` completes or when requirements are finalized.
- Before delegating work to `database-engineer`, `backend-engineer`, `ui-ux-designer`, or `frontend-engineer`.
- When refactoring a monolithic file or module into a modular feature-based structure.

## 3. Required Inputs
- **Requirements Documentation**: `docs/requirements.md` (or the user's approved functional requirements).
- **Existing Repository Layout**: Current `src/`, `package.json`, and `tsconfig.json`.
- **Architecture & Security Rules**: `.agents/rules/architecture.md` and `.agents/rules/security.md`.

## 4. Step-by-Step Execution Instructions

### Step 1: Domain & Feature Decomposition
1. Partition the system into cohesive domain feature modules (e.g., `src/features/<feature>/` on the frontend; `src/server/modules/<feature>/` on the backend; `src/shared/` for cross-layer contracts).
2. Ensure strict layer separation inside each module:
   - **Presentation**: React components/pages (frontend) and Express HTTP controllers (backend).
   - **Business Logic**: Custom hooks/stores (frontend) and domain services (backend).
   - **Data Access**: TanStack Query API clients (frontend) and Prisma repository/transaction calls (backend).

### Step 2: Define Shared TypeScript Types & Zod Schemas
1. Create or update shared contract files (e.g., `src/shared/schemas/<feature>.schema.ts` and `src/shared/types/<feature>.types.ts`).
2. Define strict Zod schemas for all request DTOs, query params, and response payloads. Derive TypeScript types using `z.infer<typeof Schema>`. Never use `any`.

### Step 3: Specify API & Data Contracts
1. For each endpoint, document:
   - HTTP Method & Path (e.g., `POST /api/v1/<resource>`)
   - Auth & RBAC Requirement
   - Request Params / Query / Body Zod Schema
   - Response Status Codes (`200`, `201`, `400`, `401`, `403`, `404`, `429`, `500`) and Response Schema

### Step 4: Establish the Multi-Agent File Ownership Matrix
1. Assign explicit directory and file ownership to each agent (`database-engineer`, `backend-engineer`, `ui-ux-designer`, `frontend-engineer`, `qa-engineer`) so no two agents edit the same file concurrently.
2. Sequence execution stages (Stage 1: Contracts & DB + UI Design → Stage 2: Backend API → Stage 3: Frontend Integration → Stage 4: Security, QA & Audit).

### Step 5: Write Architecture Spec & Verify Compilation
1. Write the complete specification to `docs/architecture.md` (or `docs/architecture/<feature>.md`).
2. Run `npx tsc -b` via `run_command` to verify that any new shared TypeScript/Zod contract files compile cleanly.

## 5. Required Outputs
- **Architecture & Module Specification**: `docs/architecture.md` (or `docs/architecture/<feature>.md`) containing:
  1. Feature Module Directory Tree
  2. Layer Responsibility & Data-Flow Diagram (Mermaid `flowchart TD` or `sequenceDiagram`)
  3. Complete API Contract Table (Method, Path, Auth/RBAC, Request/Response Schemas, Error Codes)
  4. Multi-Agent File Ownership Matrix & Execution Order
- **Shared Contract Files**: Compiling TypeScript types and Zod schemas in `src/shared/` (when applicable to the task).

## 6. Verification Criteria
- [ ] `docs/architecture.md` (or feature spec) is written and documents presentation, business logic, and data access boundaries.
- [ ] All shared TypeScript/Zod contract files compile with `npx tsc -b` (exit code `0`) and contain zero `any` types.
- [ ] No business logic is assigned to controllers or raw UI components.
- [ ] The File Ownership Matrix has zero overlapping writable files across parallel agents.

## 7. Common Failure Scenarios
- **Over-Engineering & Premature Abstractions**: Introducing generic repository factories, event buses, or deep inheritance hierarchies for simple CRUD flows. *Fix*: Keep modules direct and pragmatic per `.agents/rules/architecture.md`.
- **Duplicated Types Across Frontend & Backend**: Defining separate, drifting interfaces in client and server folders. *Fix*: Centralize contracts in `src/shared/`.
- **Concurrent File Collisions**: Assigning two agents to edit `src/main.tsx` or `package.json` simultaneously. *Fix*: Sequence shared entry-point edits in a single owner step.
