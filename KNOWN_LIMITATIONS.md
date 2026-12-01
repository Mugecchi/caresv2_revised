# CARES — Known Limitations & Future Enhancements (`KNOWN_LIMITATIONS.md`)

1. **Five Out-of-Scope Legacy Production Models Excluded by Design**:
   - Per confirmed Phase 1 scope, `budget_allocation`, `coverage_scope`, `impact_assessment`, `monitoring_compliance`, and `objectives_implementation` are intentionally omitted from v2.0. Their underlying MySQL tables remain completely untouched in production and can be added in v2.1 without breaking existing APIs.
2. **Automated Chrome DevTools Visual QA Deferred to Operator Walkthrough**:
   - Host Chrome remote debugging (`DevToolsActivePort`) was unavailable during Phase 8 (`VISUAL_QA_REPORT.md`). All TypeScript, ESLint, Vitest (23/23), and Vite build gates pass; a quick manual visual walkthrough across desktop/tablet/mobile on staging is recommended before production cutover.
3. **Frontend Bundle Chunk Size Notice**:
   - `vite build` reports a single main JS chunk (`~1.4 MB` raw / `413 KB` gzip) primarily due to eager-loaded `recharts` on `/admin/dashboard`. Converting backoffice route pages to `React.lazy` dynamic imports is a clean future optimization.
4. **Stateless JWT Cookie Revocation**:
   - Access tokens expire after 15 minutes and refresh/admin-mutation endpoints re-verify fresh DB user existence & role (`requireFreshRole`), so deleted/demoted admins lose write access immediately. Adding an optional server-side refresh token blocklist table (if DBA approves a new table in future releases) would allow instant revocation of non-admin read sessions as well.
5. **One Moderate Dev-Only Audit Advisory**:
   - `pnpm audit --audit-level=high` reports `0` High and `0` Critical vulnerabilities; 1 moderate transitive advisory remains in non-production tooling.
