import { Router } from "express";
import {
  downloadQuerySchema,
  idParamSchema,
  updateDocumentationReportBodySchema
} from "@repo/shared";
import type { DbClient } from "../../core/database/index.js";
import { requireAuth } from "../../core/middleware/authenticate.js";
import { requireRole } from "../../core/middleware/authorize.js";
import type { RateLimiters } from "../../core/middleware/rate-limit.js";
import { asyncHandler } from "../../core/middleware/types.js";
import { uploadReportFile } from "../../core/middleware/upload.js";
import { validate } from "../../core/middleware/validate.js";
import { createDocumentationReportsController } from "./documentation-reports.controller.js";
import { DocumentationReportsService } from "./documentation-reports.service.js";

export function createDocumentationReportsRouter(
  db: DbClient,
  uploadsDir: string,
  limiters: RateLimiters
): Router {
  const router = Router();
  const service = new DocumentationReportsService(db, uploadsDir);
  const controller = createDocumentationReportsController(service);

  router.use(requireAuth, requireRole("staff", "admin"));

  router.get(
    "/:id/download",
    validate({ params: idParamSchema, query: downloadQuerySchema }),
    asyncHandler(controller.download)
  );

  router.get(
    "/:id/file",
    validate({ params: idParamSchema, query: downloadQuerySchema }),
    asyncHandler(controller.download)
  );

  router.patch(
    "/:id",
    limiters.fileUpload,
    validate({ params: idParamSchema }),
    uploadReportFile,
    validate({ body: updateDocumentationReportBodySchema }),
    asyncHandler(controller.update)
  );

  router.delete(
    "/:id",
    limiters.backofficeMutation,
    validate({ params: idParamSchema }),
    asyncHandler(controller.delete)
  );

  return router;
}
