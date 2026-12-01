import { Router } from "express";
import {
  changePasswordRequestSchema,
  loginRequestSchema,
  updateProfileRequestSchema
} from "@repo/shared";
import type { DbClient } from "../../core/database/index.js";
import { requireAuth } from "../../core/middleware/authenticate.js";
import { requireRole } from "../../core/middleware/authorize.js";
import type { RateLimiters } from "../../core/middleware/rate-limit.js";
import { asyncHandler } from "../../core/middleware/types.js";
import { uploadAvatarFile } from "../../core/middleware/upload.js";
import { validate } from "../../core/middleware/validate.js";
import { createAuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";

export function createAuthRouter(
  db: DbClient,
  uploadsDir: string,
  limiters: RateLimiters
): Router {
  const router = Router();
  const service = new AuthService(db, uploadsDir);
  const controller = createAuthController(service);

  router.post(
    "/login",
    limiters.authLogin,
    validate({ body: loginRequestSchema }),
    asyncHandler(controller.login)
  );

  router.post("/refresh", limiters.authRefresh, asyncHandler(controller.refresh));
  router.post("/logout", asyncHandler(controller.logout));

  router.get("/me", requireAuth, requireRole("staff", "admin"), asyncHandler(controller.me));

  router.patch(
    "/profile",
    requireAuth,
    requireRole("staff", "admin"),
    limiters.backofficeMutation,
    validate({ body: updateProfileRequestSchema }),
    asyncHandler(controller.updateProfile)
  );

  router.post(
    "/profile/avatar",
    requireAuth,
    requireRole("staff", "admin"),
    limiters.fileUpload,
    uploadAvatarFile,
    asyncHandler(controller.updateAvatar)
  );

  router.post(
    "/change-password",
    requireAuth,
    requireRole("staff", "admin"),
    limiters.authLogin,
    validate({ body: changePasswordRequestSchema }),
    asyncHandler(controller.changePassword)
  );

  return router;
}
