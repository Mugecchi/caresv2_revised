import { Router } from "express";
import type { DbClient } from "../../core/database/index.js";
import { asyncHandler } from "../../core/middleware/types.js";
import { createHealthController } from "./health.controller.js";

export function createHealthRouter(db: DbClient): Router {
  const router = Router();
  const controller = createHealthController(db);

  router.get("/", asyncHandler(controller.check));

  return router;
}
