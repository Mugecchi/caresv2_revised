import { Router } from "express";
import type { DbClient } from "../core/database/index.js";
import type { RateLimiters } from "../core/middleware/rate-limit.js";
import { createAnalyticsRouter } from "../modules/analytics/analytics.routes.js";
import { createAuditLogsRouter } from "../modules/audit-logs/audit-logs.routes.js";
import { createAuthRouter } from "../modules/auth/auth.routes.js";
import { createDocumentationReportsRouter } from "../modules/documentation-reports/documentation-reports.routes.js";
import { createHealthRouter } from "../modules/health/health.routes.js";
import { createOrdinancesRouter } from "../modules/ordinances/ordinances.routes.js";
import { createPublicRouter } from "../modules/public/public.routes.js";
import { createSponsorsRouter } from "../modules/sponsors/sponsors.routes.js";
import { createUsersRouter } from "../modules/users/users.routes.js";

export interface ApiRouterDependencies {
  db: DbClient;
  uploadsDir: string;
  limiters: RateLimiters;
}

export function createApiRouter(deps: ApiRouterDependencies): Router {
  const router = Router();

  router.use("/health", createHealthRouter(deps.db));
  router.use("/public", createPublicRouter(deps.db, deps.uploadsDir, deps.limiters));
  router.use("/auth", createAuthRouter(deps.db, deps.uploadsDir, deps.limiters));
  router.use("/analytics", createAnalyticsRouter(deps.db));
  router.use(
    "/ordinances",
    createOrdinancesRouter(deps.db, deps.uploadsDir, deps.limiters)
  );
  router.use(
    "/documentation-reports",
    createDocumentationReportsRouter(deps.db, deps.uploadsDir, deps.limiters)
  );
  router.use("/sponsors", createSponsorsRouter(deps.db, deps.limiters));
  router.use("/audit-logs", createAuditLogsRouter(deps.db, deps.limiters));
  router.use("/users", createUsersRouter(deps.db, deps.uploadsDir, deps.limiters));

  return router;
}
