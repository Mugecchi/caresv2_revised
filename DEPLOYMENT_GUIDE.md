# CARES — Deployment Guide (`DEPLOYMENT_GUIDE.md`)

## 1. Prerequisites
- Node.js `>= 20` (tested on `v26.13.1`)
- `pnpm` `11.11.0` (via Corepack)
- **Production**: Existing MySQL 8 / MariaDB database (with full pre-deployment `mysqldump` backup)
- **Local Development**: PostgreSQL 15+ (uses `server/prisma/schema.dev.prisma`)

## 2. Local Development Quickstart (PostgreSQL)
```bash
pnpm install
pnpm --filter @repo/shared build
pnpm --filter server db:generate

# Configure server/.env (postgresql://...) and client/.env
cp server/.env.example server/.env
cp client/.env.example client/.env

# Sync dev PostgreSQL schema and seed sample data
pnpm --filter server db:dev:push
pnpm --filter server db:dev:seed

# Start dev servers (configured for ports 5050 & 5174 by default in .env.example)
pnpm dev
```
Default seeded dev accounts (refused in `NODE_ENV=production`):
- Admin (`$2b$`): `admin` / `Admin@123456`
- Legacy Staff (`$2y$` PHP hash, `"Staff"` role casing): `staff` / `Staff@123456`

## 3. Production Build & Cutover (Existing MySQL)
1. **Back up production MySQL and existing `uploads/` directory first** (see `DATABASE_MIGRATION_GUIDE.md`).
2. Configure production `server/.env` with `NODE_ENV=production`, `DATABASE_URL=mysql://...`, strong 32+ char `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`, exact HTTPS `CLIENT_URL`, `UPLOADS_DIR` pointing to the existing production uploads directory, and `TRUST_PROXY=1` (behind Nginx/Caddy).
3. Install, generate Prisma clients, and build:
   ```bash
   pnpm install --frozen-lockfile
   pnpm --filter server db:generate
   pnpm build
   ```
4. **DO NOT run `prisma db push`, `prisma migrate reset`, or `db:seed` against production.**
5. Serve `client/dist/` via Nginx/Caddy (with SPA fallback `try_files $uri /index.html`) and proxy `/api/v1` to `node server/dist/server.js` managed by `systemd` or `pm2`.
6. Verify readiness: `GET https://<domain>/api/v1/health` must return HTTP `200` with `"database": "connected"`.
