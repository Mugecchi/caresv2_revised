---
name: production-audit
description: >-
  Performs an independent production-readiness release audit requiring actual execution evidence
  for type checking, linting, automated tests, and production build, plus verification of
  environment config, migrations, logging, health checks, backups, deployment docs, and security.
  Use this skill as the final quality gate before marking a project or release ready for production.
---

# Production Audit Skill (`production-audit`)

## 1. Purpose
Serve as the **final, independent release gate** for the Antigravity Software Factory. This skill audits the entire workspace against all eight rule files in `.agents/rules/` (especially `.agents/rules/production.md` and `.agents/rules/testing.md`) and requires **actual command execution evidence** for type checking, linting, tests, and the production build before issuing a release verdict.

## 2. When It Should Be Activated
- Before declaring a feature, milestone, or application production-ready.
- When `auditor` is invoked to perform an independent quality and release review.
- When preparing a release candidate or deployment package.

## 3. Required Inputs
- **Workspace Repository**: Full access to source code, tests, build scripts, and documentation (`docs/`).
- **All Workspace Rules**: `.agents/rules/architecture.md`, `frontend.md`, `backend.md`, `database.md`, `design-system.md`, `security.md`, `testing.md`, and `production.md`.
- **Prior Audit & QA Artifacts** (if present): `docs/security-audit.md`, `docs/visual-qa-report.md`, `docs/database-migrations.md`.

## 4. Step-by-Step Execution Instructions

### Step 1: Independent Command Execution Verification (Mandatory Evidence)
Never trust claims from earlier turns or implementing agents. Execute each verification command yourself via `run_command` and record the exact exit codes and outputs:
1. **Type Checking**: Run `npx tsc -b` (or `npm run typecheck`). Must exit with code `0`.
2. **Linting**: Run `npm run lint`. Must exit with code `0`.
3. **Automated Tests**: Run the project's test suite (`npm test` / `npx vitest run`) if configured. Must exit with code `0` with zero failing tests.
4. **Production Build**: Run `npm run build`. Must exit with code `0` and produce clean production assets in `dist/` (or build output directory).

### Step 2: Code Completeness & Anti-Pattern Scan
1. Search all source files (`src/`, `backend/`, `prisma/`) for:
   - Unfinished placeholders: `TODO`, `FIXME`, `HACK`, `XXX`, `"not implemented"`, or dummy mock data in completed features.
   - Type safety violations: explicit `: any`, `as any`, or `@ts-ignore` / `@ts-expect-error` without justification.
   - Dynamic Tailwind class interpolation (e.g., template strings inside `className` that break static extraction).
2. Flag every occurrence with its exact file path and line number.

### Step 3: Architecture, Frontend, Backend & Database Compliance Check
1. **Architecture**: Confirm modular feature structure, separation of presentation/business logic/data access, and centralized shared contracts.
2. **Frontend**: Confirm every feature view implements explicit `loading`, `empty`, `error`, and `success` states.
3. **Backend & Database** (when present): Confirm thin controllers, service-layer business logic, Zod DTO validation, centralized error handling, Prisma referential integrity, indexes, and transaction usage.

### Step 4: Operational & Production Readiness Checklist
Verify and document the status of each requirement in `.agents/rules/production.md`:
1. **Environment Configuration**: `.env.example` documents all required environment variables without exposing real secrets; environment validation fails fast on missing variables.
2. **Database Migration Strategy**: Safe forward migration and rollback strategy documented.
3. **Logging, Health Checks & Error Monitoring**: Structured logging, health/readiness check strategy, and runtime error monitoring documented or implemented.
4. **Backup, Recovery & Deployment Instructions**: Reproducible build, deployment, backup, and recovery instructions documented.
5. **Security Review**: Confirm all Critical/High items from `security-audit` are resolved.

### Step 5: Issue the Production Audit Report
1. Write the comprehensive audit report to `docs/production-audit-report.md`.
2. Issue an explicit final verdict: **`APPROVED FOR PRODUCTION`** (only if all build/lint/type/test checks pass and zero blockers remain) or **`REJECTED — CHANGES REQUIRED`** with an itemized blocker list.

## 5. Required Outputs
- **Production Audit Report** (`docs/production-audit-report.md`) containing:
  1. Final Release Verdict (`APPROVED FOR PRODUCTION` or `REJECTED — CHANGES REQUIRED`)
  2. Executed Command Evidence Table (Command, Exit Code, Summary Output for `tsc`, `eslint`, `test`, `build`)
  3. 8-Rule Compliance Scorecard (`architecture`, `frontend`, `backend`, `database`, `design-system`, `security`, `testing`, `production`)
  4. Placeholder / `any` / Anti-Pattern Scan Results
  5. Operational Readiness Summary (Env Config, Migrations, Health Checks, Error Monitoring, Backups, Deployment Docs)
  6. Prioritized Blocker & Remediation List (if any)

## 6. Verification Criteria
- [ ] `npx tsc -b`, `npm run lint`, automated tests, and `npm run build` were actually executed in this audit session via `run_command`.
- [ ] The source tree was scanned for `TODO`/`FIXME` placeholders, `any` types, and hardcoded secrets.
- [ ] Every rule category in `.agents/rules/` has an evidence-backed pass/fail assessment.
- [ ] The report is saved to `docs/production-audit-report.md` and never approves a build with failing checks.

## 7. Common Failure Scenarios
- **Rubber-Stamping Without Running Commands**: Approving a release based on an implementing agent's statement that "the build passes" without running `npm run build` and `npm run lint` directly. *Fix*: Always execute the verification commands in Step 1.
- **Overlooking `TODO` or Mock Data in Production Code**: Passing a build that compiles cleanly but still returns hardcoded mock arrays or placeholder buttons. *Fix*: Always run the Step 2 completeness scan.
- **Approving Despite Lint or Type Errors**: Treating ESLint errors or TypeScript warnings as "minor" and issuing an `APPROVED` verdict. *Fix*: Any non-zero exit code from `tsc`, `eslint`, tests, or `build` must result in `REJECTED — CHANGES REQUIRED`.
