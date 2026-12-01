---
name: project-discovery
description: >-
  Conducts structured project discovery, codebase auditing, domain modeling, and requirements
  gathering to produce authoritative requirements documentation. Use this skill at the start of a
  new project, major feature initiative, or legacy codebase onboarding before architecture
  planning or implementation begins.
---

# Project Discovery Skill (`project-discovery`)

## 1. Purpose
Systematically analyze user goals, business constraints, and existing repository assets to produce a complete, unambiguous **Requirements Specification Document** (`docs/requirements.md` or feature-scoped `docs/requirements/<feature>.md`). This prevents scope drift, undocumented assumptions, and mismatched contracts downstream.

## 2. When It Should Be Activated
- At the start of a greenfield project or new product module.
- Before designing or building a multi-layer feature spanning UI, API, and database.
- When onboarding onto an existing repository whose domain rules, tech stack, or boundaries are not yet documented.
- When a user request is high-level or ambiguous and needs structured functional, non-functional, and security requirements before coding.

## 3. Required Inputs
- **User Request / Problem Statement**: The user's stated product goal, feature request, or problem description.
- **Workspace Context**: Access to the project root (`package.json`, `tsconfig*.json`, `.env.example`, `prisma/schema.prisma`, `src/`).
- **Workspace Rules**: Active standards in `.agents/rules/architecture.md` and `.agents/rules/security.md`.

## 4. Step-by-Step Execution Instructions

### Step 1: Repository & Environment Inventory
1. Read `package.json`, `tsconfig.json`, `.env.example` (never expose raw secrets from `.env`), and directory trees under `src/`, `prisma/`, and `tests/`.
2. Record the active stack versions (React, Vite, TypeScript, Express, Prisma, Tailwind CSS, testing frameworks) and existing domain modules.

### Step 2: Stakeholder & User Persona Identification
1. Identify every distinct actor/role interacting with the system (e.g., Anonymous Visitor, Authenticated User, Admin, External Webhook).
2. Define each role's permissions and trust boundaries in alignment with `.agents/rules/security.md` (RBAC and server-side authorization).

### Step 3: Functional Requirements & User Journeys
1. Break the user goal into numbered functional requirements (`FR-01`, `FR-02`, ...).
2. For every user-facing workflow, define:
   - **Entry condition & trigger**
   - **Happy-path flow**
   - **Required UI states**: `loading`, `empty`, `error`, and `success` (per `.agents/rules/frontend.md`)
   - **Validation & business rules** (inputs, limits, formats, uniqueness constraints)

### Step 4: Non-Functional, Data & Security Requirements
1. Document data entities, lifecycle rules (audit timestamps, soft deletion vs. hard deletion), and external integrations.
2. Specify security requirements (`SR-01`, ...): authentication mechanism, RBAC matrix, rate-limiting targets, file-upload constraints, and OWASP mitigations.
3. Clarify any blocking ambiguities with the user using `ask_question` rather than guessing.

### Step 5: Author the Requirements Document
1. Write the structured specification to `docs/requirements.md` (or `docs/requirements/<feature-slug>.md`).
2. Include an explicit **Out of Scope** section and measurable **Acceptance Criteria** for every functional requirement.

## 5. Required Outputs
- **Requirements Documentation File**: `docs/requirements.md` (or `docs/requirements/<feature-slug>.md`) containing:
  1. Executive Summary & Goals
  2. Current Codebase & Stack Inventory
  3. User Roles & RBAC Matrix
  4. Numbered Functional Requirements (`FR-*`) with testable Acceptance Criteria
  5. UI State Requirements (`loading`, `empty`, `error`, `success` per view)
  6. Data Entities & Security Requirements (`SR-*`)
  7. Explicit Out-of-Scope Items & Open Questions

## 6. Verification Criteria
- [ ] The requirements document exists on disk and has been read back to confirm completeness.
- [ ] Every functional requirement (`FR-*`) has concrete, testable acceptance criteria (no vague phrases like "works well" or "fast").
- [ ] Every user-facing view explicitly defines `loading`, `empty`, `error`, and `success` state behaviors.
- [ ] RBAC permissions and trust-boundary validation rules are documented for every mutation.
- [ ] Zero unresolved critical ambiguities remain.

## 7. Common Failure Scenarios
- **Skipping Codebase Inspection**: Writing requirements that conflict with existing packages, routers, or database models already in the repo. *Fix*: Always complete Step 1 before drafting requirements.
- **Missing Edge & Error States**: Only documenting the happy path and omitting `empty`, `loading`, or `error` states. *Fix*: Enforce the 4-state table for every screen.
- **Implicit Security Assumptions**: Leaving authorization or rate limiting as an afterthought. *Fix*: Require an explicit RBAC row and validation rule for each capability.
- **Silent Guessing on Ambiguous Scope**: Inventing product behaviors the user did not ask for. *Fix*: Use `ask_question` when requirements have multiple valid interpretations.
