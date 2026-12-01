# CARES — Environment Variables Reference (`ENVIRONMENT_VARIABLES.md`)

## 1. Backend (`server/.env`)

| Variable | Required | Default | Description |
| --- | :---: | --- | --- |
| `NODE_ENV` | Yes | `development` | `development`, `test`, or `production`. Enables `Secure` cookies and strict secret/DB checks in `production`. |
| `PORT` | No | `5000` | HTTP listen port for Express server (recommended `5050` locally if `5000` is occupied). |
| `CLIENT_URL` | Yes | `http://localhost:5173` | Exact frontend origin for CORS `credentials: true` and CSRF `Origin`/`Referer` guard. |
| `DATABASE_URL` | Prod: Yes | — | Auto-selects adapter: `mysql://` or `mariadb://` uses `@prisma/adapter-mariadb`; `postgresql://` or `postgres://` uses `@prisma/adapter-pg`. |
| `DB_POOL_LIMIT` | No | `10` | Max database connection pool size. |
| `DB_CONNECT_TIMEOUT_MS` | No | `10000` | Database connection acquisition timeout in milliseconds. |
| `JWT_ACCESS_SECRET` | Prod: Yes | Dev fallback | HS256 secret (`>= 32` random chars required in `production`). |
| `JWT_REFRESH_SECRET` | Prod: Yes | Dev fallback | Separate HS256 refresh secret (`>= 32` random chars required in `production`). |
| `JWT_ACCESS_EXPIRES_IN` | No | `15m` | Access cookie JWT lifetime. |
| `JWT_REFRESH_EXPIRES_IN` | No | `7d` | Refresh cookie JWT lifetime. |
| `UPLOADS_DIR` | No | `./uploads` | Root filesystem path for `ordinances/`, `documentation_reports/`, `avatars/`, and legacy root files. |
| `TRUST_PROXY` | No | `0` | Express `trust proxy` hop count (`1` when behind a single Nginx/Caddy reverse proxy). |

## 2. Frontend (`client/.env`)

| Variable | Required | Default | Description |
| --- | :---: | --- | --- |
| `VITE_API_URL` | Yes | `http://localhost:5000/api/v1` | Public API base URL (e.g. `/api/v1` behind reverse proxy or `http://localhost:5050/api/v1` in dev). |
| `VITE_PORT` | No | `5173` | Vite local dev server port (`5174` recommended if `5173` is occupied). |
| `VITE_API_PROXY_TARGET` | No | `http://localhost:5050` | Optional Vite `/api` dev proxy target. |

> **Security Rule**: Never place database URLs, JWT secrets, or private credentials in any `VITE_*` variable.
