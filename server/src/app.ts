import fs from "node:fs";
import path from "node:path";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { prisma, type DbClient } from "./core/database/index.js";
import { errorHandler } from "./core/middleware/error-handler.js";
import { notFoundHandler } from "./core/middleware/not-found.js";
import { createOriginGuard } from "./core/middleware/origin-guard.js";
import { createRateLimiters } from "./core/middleware/rate-limit.js";
import { requestLogger } from "./core/middleware/request-logger.js";
import { createApiRouter } from "./routes/index.js";

export interface AppDependencies {
  db: DbClient;
  uploadsDir: string;
  clientUrl: string;
  disableRateLimiting: boolean;
}

export function createApp(overrides: Partial<AppDependencies> = {}): Express {
  const deps: AppDependencies = {
    db: overrides.db ?? prisma,
    uploadsDir: overrides.uploadsDir ?? env.UPLOADS_DIR,
    clientUrl: overrides.clientUrl ?? env.CLIENT_URL,
    disableRateLimiting: overrides.disableRateLimiting ?? env.NODE_ENV === "test"
  };

  const app: Express = express();

  if (env.TRUST_PROXY > 0) {
    app.set("trust proxy", env.TRUST_PROXY);
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "same-site" },
      frameguard: false,
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          "default-src": ["'self'"],
          "script-src": ["'self'"],
          "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          "font-src": ["'self'", "https://fonts.gstatic.com", "data:"],
          "img-src": ["'self'", "data:", "blob:"],
          "frame-src": ["'self'", "blob:"],
          "object-src": ["'self'", "blob:"],
          "connect-src": ["'self'", deps.clientUrl],
          "frame-ancestors": ["'self'", deps.clientUrl]
        }
      }
    })
  );

  app.use(
    cors({
      origin: deps.clientUrl,
      credentials: true
    })
  );

  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));
  app.use(cookieParser());
  app.use(requestLogger);
  app.use(createOriginGuard(deps.clientUrl));

  const limiters = createRateLimiters(deps.disableRateLimiting);
  app.use(
    "/api/v1",
    createApiRouter({
      db: deps.db,
      uploadsDir: deps.uploadsDir,
      limiters
    })
  );

  // Optional single-process production mode (ideal for Windows Server behind IIS/Cloudflare/Caddy)
  if (env.SERVE_CLIENT_DIST && fs.existsSync(env.CLIENT_DIST_DIR)) {
    const indexHtmlPath = path.join(env.CLIENT_DIST_DIR, "index.html");
    app.use(express.static(env.CLIENT_DIST_DIR, { maxAge: "1h" }));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app: Express = createApp();
