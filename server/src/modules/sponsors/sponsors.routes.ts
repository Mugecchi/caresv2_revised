import { Router } from "express";
import {
  createSponsorBodySchema,
  sponsorIdParamSchema,
  sponsorsQuerySchema,
  toggleSponsorStatusBodySchema,
  updateSponsorBodySchema
} from "@repo/shared";
import type { DbClient } from "../../core/database/index.js";
import { requireAuth } from "../../core/middleware/authenticate.js";
import { requireFreshRole, requireRole } from "../../core/middleware/authorize.js";
import type { RateLimiters } from "../../core/middleware/rate-limit.js";
import { asyncHandler } from "../../core/middleware/types.js";
import { validate } from "../../core/middleware/validate.js";
import { createSponsorsController } from "./sponsors.controller.js";
import { SponsorsService } from "./sponsors.service.js";

export function createSponsorsRouter(db: DbClient, limiters: RateLimiters): Router {
  const router = Router();
  const service = new SponsorsService(db);
  const controller = createSponsorsController(service);

  router.use(requireAuth, requireRole("staff", "admin"));

  router.get(
    "/",
    validate({ query: sponsorsQuerySchema }),
    asyncHandler(controller.list)
  );

  router.post(
    "/",
    limiters.backofficeMutation,
    validate({ body: createSponsorBodySchema }),
    asyncHandler(controller.create)
  );

  router.patch(
    "/:sponsorId",
    limiters.backofficeMutation,
    validate({ params: sponsorIdParamSchema, body: updateSponsorBodySchema }),
    asyncHandler(controller.update)
  );

  router.patch(
    "/:sponsorId/status",
    limiters.backofficeMutation,
    validate({ params: sponsorIdParamSchema, body: toggleSponsorStatusBodySchema }),
    asyncHandler(controller.toggleStatus)
  );

  router.delete(
    "/:sponsorId",
    requireFreshRole(db, "admin"),
    limiters.backofficeMutation,
    validate({ params: sponsorIdParamSchema }),
    asyncHandler(controller.delete)
  );

  return router;
}
