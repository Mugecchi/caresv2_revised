import { Router } from "express";
import {
  adminResetPasswordBodySchema,
  createUserBodySchema,
  idParamSchema,
  updateUserBodySchema,
  usersQuerySchema
} from "@repo/shared";
import type { DbClient } from "../../core/database/index.js";
import { requireAuth } from "../../core/middleware/authenticate.js";
import { requireFreshRole, requireRole } from "../../core/middleware/authorize.js";
import type { RateLimiters } from "../../core/middleware/rate-limit.js";
import { asyncHandler } from "../../core/middleware/types.js";
import { uploadAvatarFile } from "../../core/middleware/upload.js";
import { validate } from "../../core/middleware/validate.js";
import { createUsersController } from "./users.controller.js";
import { UsersService } from "./users.service.js";

export function createUsersRouter(
  db: DbClient,
  uploadsDir: string,
  limiters: RateLimiters
): Router {
  const router = Router();
  const service = new UsersService(db, uploadsDir);
  const controller = createUsersController(service);

  router.use(requireAuth);

  // Authenticated staff and admins can stream avatars safely
  router.get(
    "/:id/avatar",
    requireRole("staff", "admin"),
    validate({ params: idParamSchema }),
    asyncHandler(controller.streamAvatar)
  );

  // All user administration endpoints are Admin-only
  router.get(
    "/",
    requireRole("admin"),
    validate({ query: usersQuerySchema }),
    asyncHandler(controller.list)
  );

  router.get(
    "/:id",
    requireRole("admin"),
    validate({ params: idParamSchema }),
    asyncHandler(controller.getById)
  );

  router.post(
    "/",
    requireFreshRole(db, "admin"),
    limiters.backofficeMutation,
    uploadAvatarFile,
    validate({ body: createUserBodySchema }),
    asyncHandler(controller.create)
  );

  router.patch(
    "/:id",
    requireFreshRole(db, "admin"),
    limiters.backofficeMutation,
    validate({ params: idParamSchema }),
    uploadAvatarFile,
    validate({ body: updateUserBodySchema }),
    asyncHandler(controller.update)
  );

  router.post(
    "/:id/reset-password",
    requireFreshRole(db, "admin"),
    limiters.backofficeMutation,
    validate({ params: idParamSchema, body: adminResetPasswordBodySchema }),
    asyncHandler(controller.resetPassword)
  );

  router.delete(
    "/:id",
    requireFreshRole(db, "admin"),
    limiters.backofficeMutation,
    validate({ params: idParamSchema }),
    asyncHandler(controller.delete)
  );

  return router;
}
