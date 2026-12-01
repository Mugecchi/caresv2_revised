---
name: security-audit
description: >-
  Conducts an independent security audit of authentication, server-side authorization, RBAC, Zod
  input validation, secrets exposure, rate limiting, file upload safety, dependency CVEs, and OWASP
  Top 10 vulnerabilities. Use this skill to audit new features or the full application before release.
---

# Security Audit Skill (`security-audit`)

## 1. Purpose
Perform an **independent, evidence-based security audit** of the application codebase, configuration, dependencies, and API endpoints against `.agents/rules/security.md` and the OWASP Top 10, producing a formal **Security Audit Report** (`docs/security-audit.md`) with severity-ranked findings and remediation guidance.

## 2. When It Should Be Activated
- After backend, database, or frontend feature implementation completes.
- When modifying authentication, authorization, session handling, payment flows, environment variables, or file upload endpoints.
- As a mandatory gate prior to production deployment (`production-audit`).

## 3. Required Inputs
- **Application Source Code**: Access to `src/`, `backend/` / `server/`, `prisma/`, `package.json`, `vite.config.ts`, `.gitignore`, and `.env` configurations.
- **Security Standards**: `.agents/rules/security.md`.

## 4. Step-by-Step Execution Instructions

### Step 1: Secrets & Credential Exposure Scan
1. Inspect `.gitignore` to confirm `.env`, `.env.*` (except `.env.example`), private keys (`*.pem`, `*.key`), and `client_secret*.json` are ignored from version control.
2. Scan `src/` and public assets for hardcoded API keys, JWT secrets, database credentials, private OAuth `client_secret` values, or sensitive tokens bundled into client-side code (`VITE_*` variables are public in browser bundles and must never hold private server secrets).
3. Check error handlers and logger calls to verify passwords, tokens, and session cookies are never written to logs or error responses.

### Step 2: Authentication, Session & Server-Side Authorization (RBAC) Audit
1. Enumerate every backend route and mutation endpoint.
2. Verify that every protected endpoint enforces authentication and server-side authorization / resource-ownership checks (never relying on frontend route guards or hidden UI buttons alone).
3. Verify RBAC enforcement and principle-of-least-privilege permissions for role-restricted actions.
4. Inspect token/cookie settings (`HttpOnly`, `Secure`, `SameSite`, expiration, and rotation).

### Step 3: Input Validation, File Uploads & Rate Limiting Audit
1. Confirm every trust boundary (`req.body`, `req.query`, `req.params`, webhooks, URL parameters) validates and sanitizes input using strict Zod schemas.
2. Audit file upload handlers for:
   - Strict allowlist of MIME types and file extensions
   - File size limits and content signature (magic-byte) checks
   - Filename sanitization (preventing path traversal `../`) and storage outside executable web roots
3. Verify rate limiting is active on login, registration, password reset, and resource-intensive endpoints.

### Step 4: OWASP Top 10 & Client-Side Vulnerability Audit
1. **Injection (SQL / NoSQL / Command)**: Check for raw SQL (`$queryRawUnsafe`), shell command interpolation (`child_process.exec` with user input), or unvalidated query operators.
2. **XSS & CSRF**: Check for `dangerouslySetInnerHTML`, unvalidated `href="javascript:..."` URLs, missing CORS restrictions, or missing CSRF protections.
3. **SSRF**: Check any server-side `fetch()` or HTTP client calls that accept user-supplied URLs.

### Step 5: Dependency Vulnerability Audit & Report Generation
1. Run `npm audit` via `run_command` to inspect third-party dependencies for known CVEs.
2. Write the complete audit findings to `docs/security-audit.md` with severity ratings (`Critical`, `High`, `Medium`, `Low`, `Info`), exact `file://` links with line numbers, proof-of-concept risk explanation, and concrete remediation code.

## 5. Required Outputs
- **Security Audit Report** (`docs/security-audit.md`) containing:
  1. Executive Audit Verdict (`PASS`, `CONDITIONAL_PASS`, or `FAIL / BLOCKED`)
  2. Rule-by-Rule Compliance Table against `.agents/rules/security.md`
  3. Dependency Vulnerability Summary (`npm audit` output)
  4. Detailed Findings with Severity, File/Line Citations, Exploit Scenario, and Remediation Steps

## 6. Verification Criteria
- [ ] All routes, trust boundaries, environment files, and client bundle imports have been independently inspected.
- [ ] `npm audit` has been executed via `run_command` and its real output recorded.
- [ ] Every finding cites exact file paths and line numbers (`[file.ts](file:///.../file.ts#L10-L25)`).
- [ ] Zero `Critical` or `High` vulnerabilities remain unflagged.

## 7. Common Failure Scenarios
- **Bundling Server Secrets in `VITE_*` Variables**: Treating `import.meta.env.VITE_SECRET` as private when Vite embeds all `VITE_*` variables directly into the public browser bundle. *Fix*: Flag any private secret or `client_secret` exposed to frontend code.
- **Trusting Client-Supplied `userId` or `role`**: Accepting `req.body.userId` or `req.body.role` instead of reading the authenticated principal from the verified server session/JWT. *Fix*: Enforce server-side identity extraction.
- **Superficial Audit Without Reading Route Files**: Claiming "no vulnerabilities found" without reading the actual controller/middleware code and running `npm audit`. *Fix*: Inspect every route and run the audit command.
