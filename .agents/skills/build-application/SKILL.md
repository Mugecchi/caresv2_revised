---
name: build-application
description: >-
  Coordinates the complete autonomous software development lifecycle, from requirements discovery
  through architecture, design, implementation, testing, security auditing, visual refinement, and
  production readiness.
---

# Master Orchestration Skill (`build-application`)

## 1. Purpose
Orchestrate the complete, end-to-end software development lifecycle across all eight custom Antigravity agents (`architect`, `ui-ux-designer`, `frontend-engineer`, `backend-engineer`, `database-engineer`, `security-engineer`, `qa-engineer`, and `auditor`) and all nine domain skills (`project-discovery`, `architecture-planning`, `database-design`, `api-development`, `ui-design`, `feature-development`, `visual-qa`, `security-audit`, and `production-audit`), while enforcing every rule in `.agents/rules/`.

## 2. When It Should Be Activated
- When the user asks to build, architect, or deliver a complete application or major multi-module product from requirements through production readiness.
- When coordinating a multi-phase autonomous engineering workflow requiring milestone approvals, strict file-ownership isolation, independent testing, security auditing, visual browser verification, and release sign-off.

## 3. Required Inputs
- **User Application Brief / Prompt**: The user's product vision, feature request, or problem statement.
- **Configured Agents**: `.agents/agents/{architect,ui-ux-designer,frontend-engineer,backend-engineer,database-engineer,security-engineer,qa-engineer,auditor}/agent.md`.
- **Configured Skills**: `.agents/skills/{project-discovery,architecture-planning,database-design,api-development,ui-design,feature-development,visual-qa,security-audit,production-audit}/SKILL.md`.
- **Workspace Rules**: `.agents/rules/{architecture,frontend,backend,database,design-system,security,testing,production}.md`.

---

## 4. Step-by-Step Execution Process

Use `update_steps` at the start of execution to display the 10 lifecycle phases to the user and update progress as each phase completes. Pause for user inspection and approval at key milestone gates (Requirements, Architecture, Design Direction, and Release Readiness).

---

### PHASE 1: REQUIREMENTS DISCOVERY

**Agent Activated**: `architect` (using the `project-discovery` skill)

1. Invoke `architect` via `invoke_subagent` (`TypeName: "architect"`, `Role: "Project Architect - Discovery"`) to:
   - Analyze the user's application requirements and existing workspace context.
   - Identify stakeholders and user roles.
   - Identify application modules.
   - Identify functional requirements (`FR-*`) with testable acceptance criteria.
   - Identify non-functional requirements (`NFR-*`, including performance, accessibility, and state coverage).
   - Identify external integrations.
   - Identify constraints and technical/product risks.
   - Identify missing information.
2. Ask the user (via `ask_question`) **only** for decisions that materially affect implementation.
3. Produce the following root/documentation deliverables:
   - `REQUIREMENTS.md`
   - `FEATURE_MATRIX.md`
   - `USER_ROLES.md`
4. **Milestone Gate 1**: Do **not** begin implementation during Phase 1. Present the requirements deliverables to the user for inspection and confirm alignment before proceeding.

---

### PHASE 2: ARCHITECTURE

**Agents Coordinated**: `architect`, `database-engineer`, `backend-engineer`, `frontend-engineer` (using `architecture-planning` and `database-design` skills)

1. Coordinate `architect` alongside `database-engineer`, `backend-engineer`, and `frontend-engineer` to define:
   - Repository structure (modular feature-based layout).
   - Application architecture (clear separation of presentation, business logic, and data access).
   - Database schema (PostgreSQL + Prisma models, relations, referential integrity, indexes, unique constraints, and soft deletion).
   - API contracts (REST endpoints, status codes, DTO payloads, and error formats).
   - Authentication strategy (session/token lifecycle).
   - Authorization strategy (server-side RBAC matrix per endpoint and resource).
   - Shared types and Zod validation schemas (`src/shared/`).
   - Module and file ownership matrix (ensuring zero concurrent edits on the same file).
   - Development and deployment environments.
2. Produce the following deliverables:
   - `ARCHITECTURE.md`
   - `DATABASE.md`
   - `API_CONTRACTS.md`
   - `IMPLEMENTATION_PLAN.md`
3. **Conflict Resolution Gate**: Resolve all architecture, schema, or contract conflicts between database, backend, and frontend layers before moving to Phase 3.

---

### PHASE 3: DESIGN

**Agent Activated**: `ui-ux-designer` (using the `ui-design` skill)

1. Invoke `ui-ux-designer` (`TypeName: "ui-ux-designer"`, `Role: "Principal UI/UX Designer"`) to:
   - Establish commercial SaaS visual direction (avoiding generic AI dashboard aesthetics, unnecessary gradients, and excessive glassmorphism).
   - Research design references appropriate to the product domain.
   - Define typography hierarchy and font scales.
   - Define colors and semantic design tokens (Tailwind CSS v4 / CSS custom properties with WCAG AA+ contrast).
   - Define spacing and `shadcn/ui` (Base UI) + Lucide icon component standards.
   - Design navigation and page layouts.
   - Establish responsive behavior across mobile, tablet, and desktop breakpoints.
   - Define interaction patterns and all mandatory states (`default`, `hover`, `focus-visible`, `active`, `disabled`, plus view states `loading`, `empty`, `error`, `success`).
   - Define accessibility requirements (contrast, landmarks, keyboard navigation, focus management).
2. Produce the following deliverables:
   - `DESIGN_SYSTEM.md`
   - `PAGE_SPECIFICATIONS.md`
   - `COMPONENT_GUIDELINES.md`
3. **Milestone Gate 2 (Mandatory Approval)**: Both `architect` and the **user** must inspect and approve the design direction (`DESIGN_SYSTEM.md`, `PAGE_SPECIFICATIONS.md`, `COMPONENT_GUIDELINES.md`) before Phase 4 implementation begins.

---

### PHASE 4: IMPLEMENTATION

**Agents Delegated**: `database-engineer`, `backend-engineer`, `frontend-engineer` (guided by `ui-ux-designer` specifications and `feature-development` / `api-development` / `database-design` skills)

1. Divide implementation into independently deliverable feature modules according to `IMPLEMENTATION_PLAN.md`.
2. Enforce strict implementation rules:
   - **Clear File Ownership**: Assign disjoint file sets to each agent:
     - `database-engineer` owns `prisma/**` and `src/server/db/**`.
     - `backend-engineer` owns `src/server/modules/**` (or `backend/src/**`).
     - `frontend-engineer` owns `src/features/**`, `src/components/**`, `src/hooks/**`, `src/stores/**`, `src/routes/**`.
     - `architect` owns `src/shared/**`.
   - **Interfaces First**: Author and type-check shared TypeScript interfaces and Zod schemas in `src/shared/` before launching parallel implementation.
   - **Zero Concurrent File Collisions**: Never allow two agents to modify the same file simultaneously.
   - **Complete Functionality**: Implement full business logic, persistence, validation, and UI state coverage (`loading`, `empty`, `error`, `success`)—no `TODO` stubs, mock placeholders, or `any` types.
   - **Continuous Integration & Module Testing**: Integrate and run `npx tsc -b` and relevant unit/module tests after each module lands.
   - **Living Documentation**: Keep architecture and API docs synchronized with implementation.
   - **Parallel Execution**: Recommend or use `/swarm` (when the user explicitly invokes `/swarm` in the current Antigravity interface) or parallel `invoke_subagent` / `run_workflow` stages for independent modules with isolated file ownership.

---

### PHASE 5: INTEGRATION

**Agents Coordinated**: `backend-engineer`, `frontend-engineer`, `database-engineer`

1. Connect the React frontend (TanStack Query, React Hook Form + Zod, Zustand, React Router v7) to the real Express backend endpoints.
2. Verify end-to-end persistence and transactional database operations against PostgreSQL + Prisma.
3. Verify authentication flows (login, logout, session/token refresh, protected route redirects).
4. Verify server-side authorization and RBAC enforcement for every role in `USER_ROLES.md`.
5. Verify centralized error handling and user-friendly error state rendering.
6. Verify client and server form validation using shared Zod schemas.
7. Verify pagination, filtering, sorting, and searching where required by `FEATURE_MATRIX.md`.
8. **Zero Simulation Rule**: Remove any residual mock data arrays, fake timers, or simulated API responses.

---

### PHASE 6: TESTING

**Agent Activated**: `qa-engineer` (using the `testing.md` rule and verification workflows)

1. Invoke `qa-engineer` (`TypeName: "qa-engineer"`, `Role: "Lead QA & Test Engineer"`) to author and execute:
   - TypeScript compiler checks (`npx tsc -b`).
   - Lint checks (`npm run lint`).
   - Unit tests for domain services, business logic, stores, and Zod schemas.
   - Integration tests for all REST API endpoints (happy paths, `400` validation errors, `401`/`403` auth checks, `404` not found).
   - End-to-End (E2E) tests covering major user journeys.
   - Regression tests for existing functionality.
2. Record the **actual terminal commands executed and their verbatim results/exit codes**.
3. Never conceal, skip, or delete failed tests. Route any discovered defects back to the owning engineering agent (`frontend-engineer`, `backend-engineer`, or `database-engineer`), apply fixes, and re-run the test suite until green.

---

### PHASE 7: SECURITY

**Agent Activated**: `security-engineer` (using the `security-audit` skill)

1. Invoke `security-engineer` (`TypeName: "security-engineer"`, `Role: "Principal Security Auditor"`) to independently inspect:
   - Authentication & session lifecycle security.
   - Role-Based Access Control (RBAC) against `USER_ROLES.md`.
   - Server-side API authorization and resource-ownership checks on every endpoint.
   - Zod input validation and sanitization at all trust boundaries.
   - Database security (parameterized Prisma queries, least privilege, no raw injection vectors).
   - Safe file upload handling (MIME type, size limits, magic bytes, sanitized filenames, non-executable storage).
   - Secrets management (`.gitignore`, `.env`, zero private secrets in client `VITE_*` bundles or logs).
   - Dependency vulnerabilities (`npm audit`).
   - Common OWASP Top 10 risks (XSS, CSRF, SSRF, injection, broken access control, security misconfiguration).
2. Document all findings and required remediations.
3. Route any Critical or High findings to the owning engineer for immediate remediation and have `security-engineer` re-verify.

---

### PHASE 8: VISUAL REFINEMENT

**Agents Activated**: `ui-ux-designer` and `qa-engineer` (using the `visual-qa` skill and `browser` subagent)

1. Start the application server (`npm run dev` or `npm run build && npm run preview` via `run_command` with `IsDaemon: true`).
2. Delegate live browser inspection to the `browser` subagent (`Model: "flash"`) to visually inspect and capture screenshots of:
   - Every major page and route.
   - Navigation bars, sidebars, and breadcrumbs.
   - Data tables, lists, pagination, and filters.
   - Forms, validation error messages, and submission states.
   - Dialogs, modals, popovers, and focus traps.
   - Dashboards and cards.
   - Loading states (skeletons/spinners).
   - Empty states and Error states.
   - Responsive Mobile (`375×812`), Tablet (`768×1024`), and Desktop (`1280×800`+) layouts.
3. Verify findings against `BROWSER_HOST_FACTS` and identify any:
   - Misalignment or overflow.
   - Inconsistent spacing or padding.
   - Poor typography hierarchy or contrast.
   - Unnecessary visual clutter, generic AI gradients, or excessive glassmorphism.
   - Broken mobile responsiveness.
   - Inconsistent component states or poor interaction feedback.
4. Have `frontend-engineer` / `ui-ux-designer` fix every visual defect and **repeat live browser inspection** until `ui-ux-designer` approves the rendered interface.

---

### PHASE 9: INDEPENDENT AUDIT

**Agent Activated**: `auditor` (using the `production-audit` skill)

1. Invoke `auditor` (`TypeName: "auditor"`, `Role: "Independent Release Auditor"`) to independently verify:
   - Requirements coverage against `REQUIREMENTS.md` and `FEATURE_MATRIX.md`.
   - Architecture consistency against `ARCHITECTURE.md` and `.agents/rules/architecture.md`.
   - Complete functionality (zero `TODO` comments, mock stubs, or `any` types).
   - Database integration, indexes, and transaction safety.
   - API behavior, validation, and centralized error handling.
   - Server-side authorization and RBAC enforcement.
   - Independent execution of test results (`tsc -b`, `eslint`, unit/integration/E2E tests).
   - Resolution of all security findings from Phase 7.
   - Responsive design and visual QA evidence from Phase 8.
   - Clean production build (`npm run build`).
   - Completeness and accuracy of documentation.
2. **Mandatory Rejection Rule**: `auditor` cannot approve work based solely on implementing agents' claims and **must reject incomplete or unverified work**, looping back to the responsible phase until every gate passes with hard evidence.

---

### PHASE 10: RELEASE PREPARATION

**Agents Coordinated**: `architect` and `auditor`

1. Produce the release documentation suite:
   - `RELEASE_REPORT.md`
   - `DEPLOYMENT_GUIDE.md`
   - `ENVIRONMENT_VARIABLES.md`
   - `DATABASE_MIGRATION_GUIDE.md`
   - `KNOWN_LIMITATIONS.md`
2. Verify all mandatory conditions before declaring the application **Production-Ready**:
   - [ ] Successful production build (`npm run build` exits with code `0`).
   - [ ] Passing required tests (`tsc -b`, `eslint`, unit, integration, and E2E tests exit with code `0`).
   - [ ] Zero unresolved Critical or High security findings.
   - [ ] Zero unresolved critical functionality defects or placeholder stubs.
   - [ ] Verified major user journeys in the live browser.
   - [ ] Documented deployment, migration, backup, and recovery procedures.
3. **Production Safety Guardrail**: Never deploy to production or execute destructive production database changes (`prisma migrate reset`, `DROP`, etc.) without explicit user approval.

---

## 5. Required Outputs & Final Report Format

Across the 10 phases, the skill produces:
- **Phase 1**: `REQUIREMENTS.md`, `FEATURE_MATRIX.md`, `USER_ROLES.md`
- **Phase 2**: `ARCHITECTURE.md`, `DATABASE.md`, `API_CONTRACTS.md`, `IMPLEMENTATION_PLAN.md`
- **Phase 3**: `DESIGN_SYSTEM.md`, `PAGE_SPECIFICATIONS.md`, `COMPONENT_GUIDELINES.md`
- **Phases 4–8**: Full application source code, database schema & migrations, automated test suites, security audit report, and live browser visual QA screenshots.
- **Phase 10**: `RELEASE_REPORT.md`, `DEPLOYMENT_GUIDE.md`, `ENVIRONMENT_VARIABLES.md`, `DATABASE_MIGRATION_GUIDE.md`, `KNOWN_LIMITATIONS.md`

### Final Report to the User
Upon completing Phase 10, present a structured **Final Report** containing all 10 required sections with clickable `file://` links and actual command evidence:
1. **Implemented Features** (mapped to `FEATURE_MATRIX.md`)
2. **Completed Modules** (frontend, backend, shared contracts)
3. **Database Changes** (models, relations, indexes, migrations)
4. **API Endpoints** (methods, routes, auth/RBAC, validation schemas)
5. **Test Results** (exact commands run, pass counts, exit codes)
6. **Security Audit Findings** (summary of checks, `npm audit`, remediations verified)
7. **Visual QA Results** (viewports tested, states verified, host-verified screenshots)
8. **Outstanding Issues / Known Limitations** (linked to `KNOWN_LIMITATIONS.md`)
9. **Deployment Instructions** (linked to `DEPLOYMENT_GUIDE.md`, `ENVIRONMENT_VARIABLES.md`, and `DATABASE_MIGRATION_GUIDE.md`)
10. **Final Readiness Assessment** (evidence-backed `PRODUCTION READY` or `NOT READY — BLOCKERS LISTED` verdict)

---

## 6. Verification Criteria
- [ ] All 10 lifecycle phases were executed in order with milestone approvals respected.
- [ ] All 15 required markdown deliverables (`REQUIREMENTS.md`, `FEATURE_MATRIX.md`, `USER_ROLES.md`, `ARCHITECTURE.md`, `DATABASE.md`, `API_CONTRACTS.md`, `IMPLEMENTATION_PLAN.md`, `DESIGN_SYSTEM.md`, `PAGE_SPECIFICATIONS.md`, `COMPONENT_GUIDELINES.md`, `RELEASE_REPORT.md`, `DEPLOYMENT_GUIDE.md`, `ENVIRONMENT_VARIABLES.md`, `DATABASE_MIGRATION_GUIDE.md`, `KNOWN_LIMITATIONS.md`) exist and are complete.
- [ ] Zero concurrent file-modification conflicts occurred across delegated agents.
- [ ] `auditor` independently ran and verified `tsc`, `eslint`, tests, and `npm run build` with exit code `0`.
- [ ] Visual refinement used live browser automation (`browser` subagent) verified by `BROWSER_HOST_FACTS`.
- [ ] Final production readiness is backed by verifiable command and test evidence.

## 7. Common Failure Scenarios
- **Skipping Milestone Approvals**: Proceeding directly from Requirements or Design into coding without letting the user inspect and approve `REQUIREMENTS.md` or `DESIGN_SYSTEM.md`. *Fix*: Stop at Milestone Gates 1 and 2 to get user approval when material decisions or design direction are established.
- **Parallel Agents Editing Shared Files**: Launching `frontend-engineer` and `backend-engineer` simultaneously without locking `src/shared/` contracts first. *Fix*: Always finalize shared types/schemas in Phase 2 / pre-Phase 4 before parallel delegation.
- **Claiming Readiness Without Independent Auditor Execution**: Reporting tests or builds passed based on an earlier subagent message after subsequent edits were made. *Fix*: Phase 9 (`auditor`) must re-run all verification commands after the final Phase 8 visual fixes.
- **Simulated APIs or Hardcoded Data in Phase 5**: Leaving mock data fallbacks inside frontend hooks instead of connecting to real Express + Prisma endpoints. *Fix*: Enforce the Phase 5 Zero Simulation Rule and verify persistence in Phase 9.
