# Full-stack Application Starter

Reusable full-stack monorepo template.

## Tech Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS v4
- shadcn/ui (Base UI)
- TanStack Query
- Zustand
- React Hook Form
- React Router v7

### Backend

- Node.js
- Express
- TypeScript
- Prisma
- PostgreSQL
- Zod

### Workspace

- pnpm
- Shared TypeScript package

## Project Structure

- `client/` — Frontend application
- `server/` — Backend application
- `shared/` — Shared schemas, types, contracts, and constants
- `.agents/` — Antigravity agents, rules, and skills
- `docs/` — Architecture and documentation
- `scripts/` — Automation scripts

## Requirements

- Node.js 22+
- pnpm 11+

## Setup

```powershell
pnpm install
pnpm dev
```

## Notes

This repository is intended to be used as a GitHub template.

Each project created from this starter should have its own repository, environment configuration, and database.
