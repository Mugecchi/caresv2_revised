import { Router } from "express";
import {
  auditLogsExportQuerySchema,
  auditLogsQuerySchema,
  idParamSchema
} from "@repo/shared";
import type { DbClient } from "../../core/database/index.js";
import { requireAuth } from "../../core/middleware/authenticate.js";
import { requireFreshRole, requireRole } from "../../core/middleware/authorize.js";
import type { RateLimiters } from "../../core/middleware/rate-limit.js";
import { asyncHandler } from "../../core/middleware/types.js";
import { validate } from "../../core/middleware/validate.js";
import { createAuditLogsController } from "./audit-logs.controller.js";
import { AuditLogsService } from "./audit-logs.service.js";

export function createAuditLogsRouter(db: DbClient, limiters: RateLimiters): Router {
  const router = Router();
  const service = new AuditLogsService(db);
  const controller = createAuditLogsController(service);

  router.use(requireAuth, requireRole("staff", "admin"));

  router.get(
    "/",
    validate({ query: auditLogsQuerySchema }),
    asyncHandler(controller.list)
  );

  router.get(
    "/export",
    validate({ query: auditLogsExportQuerySchema }),
    asyncHandler(controller.exportCsv)
  );

  router.patch(
    "/:id/archive",
    requireFreshRole(db, "admin"),
    limiters.backofficeMutation,
    validate({ params: idParamSchema }),
    asyncHandler(controller.archive)
  );

  router.patch(
    "/:id/restore",
    requireFreshRole(db, "admin"),
    limiters.backofficeMutation,
    validate({ params: idParamSchema }),
    asyncHandler(controller.restore)
  );

  return router;
}
