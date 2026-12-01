import { Router } from "express";
import {
  downloadQuerySchema,
  idParamSchema,
  publicOrdinancesQuerySchema
} from "@repo/shared";
import type { DbClient } from "../../core/database/index.js";
import type { RateLimiters } from "../../core/middleware/rate-limit.js";
import { asyncHandler } from "../../core/middleware/types.js";
import { validate } from "../../core/middleware/validate.js";
import { createPublicController } from "./public.controller.js";
import { PublicPortalService } from "./public.service.js";

export function createPublicRouter(
  db: DbClient,
  uploadsDir: string,
  limiters: RateLimiters
): Router {
  const router = Router();
  const service = new PublicPortalService(db, uploadsDir);
  const controller = createPublicController(service);

  router.get(
    "/ordinances",
    limiters.publicRead,
    validate({ query: publicOrdinancesQuerySchema }),
    asyncHandler(controller.listOrdinances)
  );

  router.get("/ordinances/filters", limiters.publicRead, asyncHandler(controller.getFacets));

  router.get(
    "/ordinances/:id",
    limiters.publicRead,
    validate({ params: idParamSchema }),
    asyncHandler(controller.getOrdinanceDetail)
  );

  router.get(
    "/ordinances/:id/download",
    limiters.publicDownload,
    validate({ params: idParamSchema, query: downloadQuerySchema }),
    asyncHandler(controller.downloadOrdinance)
  );

  router.get(
    "/documentation-reports/:id/download",
    limiters.publicDownload,
    validate({ params: idParamSchema, query: downloadQuerySchema }),
    asyncHandler(controller.downloadReport)
  );

  router.post("/visits", limiters.publicVisit, asyncHandler(controller.recordVisit));

  return router;
}
