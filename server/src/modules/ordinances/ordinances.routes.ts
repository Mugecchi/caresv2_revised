import { Router } from "express";
import {
  backofficeOrdinancesQuerySchema,
  createDocumentationReportBodySchema,
  createOrdinanceBodySchema,
  downloadQuerySchema,
  idParamSchema,
  ordinanceIdParamSchema,
  updateOrdinanceBodySchema
} from "@repo/shared";
import type { DbClient } from "../../core/database/index.js";
import { requireAuth } from "../../core/middleware/authenticate.js";
import { requireRole } from "../../core/middleware/authorize.js";
import type { RateLimiters } from "../../core/middleware/rate-limit.js";
import { asyncHandler } from "../../core/middleware/types.js";
import { uploadOrdinanceFile, uploadReportFile } from "../../core/middleware/upload.js";
import { validate } from "../../core/middleware/validate.js";
import { createDocumentationReportsController } from "../documentation-reports/documentation-reports.controller.js";
import { DocumentationReportsService } from "../documentation-reports/documentation-reports.service.js";
import { createOcrController } from "../ocr/ocr.controller.js";
import { OcrService } from "../ocr/ocr.service.js";
import { createOrdinancesController } from "./ordinances.controller.js";
import { OrdinancesService } from "./ordinances.service.js";

export function createOrdinancesRouter(
  db: DbClient,
  uploadsDir: string,
  limiters: RateLimiters
): Router {
  const router = Router();
  const service = new OrdinancesService(db, uploadsDir);
  const controller = createOrdinancesController(service);
  const reportsService = new DocumentationReportsService(db, uploadsDir);
  const reportsController = createDocumentationReportsController(reportsService);
  const ocrService = new OcrService(db);
  const ocrController = createOcrController(ocrService);

  router.use(requireAuth, requireRole("staff", "admin"));

  router.post(
    "/ocr-extract",
    limiters.fileUpload,
    uploadOrdinanceFile,
    asyncHandler(ocrController.extract)
  );

  router.get(
    "/",
    validate({ query: backofficeOrdinancesQuerySchema }),
    asyncHandler(controller.list)
  );

  router.post(
    "/",
    limiters.fileUpload,
    uploadOrdinanceFile,
    validate({ body: createOrdinanceBodySchema }),
    asyncHandler(controller.create)
  );

  router.get(
    "/:ordinanceId/documentation-reports",
    validate({ params: ordinanceIdParamSchema }),
    asyncHandler(reportsController.listByOrdinance)
  );

  router.post(
    "/:ordinanceId/documentation-reports",
    limiters.fileUpload,
    validate({ params: ordinanceIdParamSchema }),
    uploadReportFile,
    validate({ body: createDocumentationReportBodySchema }),
    asyncHandler(reportsController.create)
  );

  router.get(
    "/:id",
    validate({ params: idParamSchema }),
    asyncHandler(controller.getById)
  );

  router.get(
    "/:id/file",
    validate({ params: idParamSchema, query: downloadQuerySchema }),
    asyncHandler(controller.streamFile)
  );

  router.patch(
    "/:id",
    limiters.fileUpload,
    validate({ params: idParamSchema }),
    uploadOrdinanceFile,
    validate({ body: updateOrdinanceBodySchema }),
    asyncHandler(controller.update)
  );

  router.delete(
    "/:id",
    limiters.backofficeMutation,
    validate({ params: idParamSchema }),
    asyncHandler(controller.softDelete)
  );

  router.post(
    "/:id/restore",
    limiters.backofficeMutation,
    validate({ params: idParamSchema }),
    asyncHandler(controller.restore)
  );

  return router;
}
