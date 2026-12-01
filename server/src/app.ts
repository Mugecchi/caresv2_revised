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
          "object-src": ["'self'"],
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

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app: Express = createApp();
