---
trigger: model_decision
description: Production readiness standards covering type checking, linting, builds, environment config, migrations, logging, health checks, error monitoring, backups, deployment, and security review.
---

# Production Readiness Standards

- **Build & Static Verification**: Require passing type checking (`tsc`), linting (`eslint`), and a clean production build before release.
- **Environment Configuration**: Use validated, environment-specific configuration with clear separation between development, staging, and production.
- **Database Migration Strategy**: Maintain an automated, forward-safe database migration and rollback strategy for production deployments.
- **Logging & Health Checks**: Provide structured logging and dedicated health/readiness check endpoints.
- **Error Monitoring**: Configure an error tracking and alerting strategy for runtime exceptions and failed background jobs.
- **Backup & Recovery**: Document database and asset backup schedules along with tested point-in-time recovery procedures.
- **Deployment Instructions**: Maintain clear, reproducible build, environment setup, and deployment instructions.
- **Security Review**: Complete a security review covering dependencies, secrets, access controls, and exposed headers/endpoints.
- **No Unfinished Placeholders**: Never ship `TODO` stubs, mock data fallbacks, or unfinished placeholders in completed features.
