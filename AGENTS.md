# Full-stack Application Starter

You are working in a reusable full-stack application template.

## Architecture
- Monorepo managed by pnpm workspaces.
- client: React, Vite, TypeScript.
- server: Express, TypeScript, Prisma.
- shared: reusable TypeScript types, Zod schemas, API contracts and constants.
- Database: PostgreSQL.

## Engineering Standards
- Strict TypeScript.
- Never use `any`.
- Keep controllers thin; business logic belongs in backend services.
- Use shared schemas and contracts as the single source of truth.
- Never duplicate authoritative business logic in the frontend.
- Enforce authentication and authorization on the backend.
- Use modular, feature-oriented architecture.
- Keep frontend components reusable and accessible.
- Use shadcn/ui with Base UI and Tailwind CSS v4.
- Avoid dynamic Tailwind class construction.
- Validate environment variables.
- Never commit secrets.

## Quality Gates
- TypeScript compilation must pass.
- ESLint must pass.
- Tests must pass.
- Production builds must pass.
- Database changes must use Prisma migrations.
- Never mark incomplete functionality as complete.

## Agent Coordination
- Architect owns technical planning and file ownership.
- Engineers must respect assigned file boundaries.
- QA independently verifies functionality.
- Security Engineer reviews security-sensitive changes.
- Auditor independently verifies release readiness.
