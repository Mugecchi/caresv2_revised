import { Router } from "express";
import { analyticsDashboardQuerySchema } from "@repo/shared";
import type { DbClient } from "../../core/database/index.js";
import { requireAuth } from "../../core/middleware/authenticate.js";
import { requireRole } from "../../core/middleware/authorize.js";
import { asyncHandler } from "../../core/middleware/types.js";
import { validate } from "../../core/middleware/validate.js";
import { createAnalyticsController } from "./analytics.controller.js";
import { AnalyticsService } from "./analytics.service.js";

export function createAnalyticsRouter(db: DbClient): Router {
  const router = Router();
  const service = new AnalyticsService(db);
  const controller = createAnalyticsController(service);

  router.get(
    "/dashboard",
    requireAuth,
    requireRole("staff", "admin"),
    validate({ query: analyticsDashboardQuerySchema }),
    asyncHandler(controller.getDashboard)
  );

  return router;
}
