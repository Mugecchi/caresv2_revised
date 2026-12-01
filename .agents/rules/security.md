---
trigger: always_on
description: Security standards covering server-side authorization, RBAC, input validation, authentication, secrets protection, rate limiting, safe file uploads, and OWASP protections.
---

# Security Standards

- **Server-Side Authorization**: Enforce authorization checks on the server for every protected resource and action; never rely on client-side checks alone.
- **Role-Based Access Control (RBAC)**: Apply RBAC and principle-of-least-privilege permissions where appropriate.
- **Input Validation**: Validate and sanitize all incoming data at trust boundaries using strict schemas.
- **Authentication & Session Management**: Implement secure authentication, token/cookie handling, and session lifecycle management.
- **Secrets Management**: Never expose API keys, credentials, or private secrets in client bundles, logs, error responses, or version control.
- **Rate Limiting**: Apply rate limiting and abuse protection on authentication, mutation, and other sensitive endpoints.
- **Safe File Uploads**: Validate file types, sizes, and content signatures, store uploads safely outside executable paths, and sanitize filenames.
- **OWASP Protection**: Actively guard against common OWASP Top 10 vulnerabilities (SQL/NoSQL injection, XSS, CSRF, SSRF, broken access control, and security misconfigurations).
