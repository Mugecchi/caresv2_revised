import type { Request, Response } from "express";
import {
  COOKIE_NAMES,
  HTTP_STATUS,
  type ChangePasswordRequest,
  type LoginRequest,
  type UpdateProfileRequest
} from "@repo/shared";
import { UnauthorizedError } from "../../core/errors/app-error.js";
import { getValidatedBody } from "../../core/middleware/validate.js";
import { clearAuthCookies, setAuthCookies } from "../../core/utils/cookies.js";
import type { AuthService } from "./auth.service.js";

export function createAuthController(service: AuthService) {
  return {
    async login(_req: Request, res: Response): Promise<void> {
      const body = getValidatedBody<LoginRequest>(res);
      const { user, accessToken, refreshToken } = await service.login(body);
      setAuthCookies(res, { accessToken, refreshToken });
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: user,
        message: "Signed in successfully."
      });
    },

    async refresh(req: Request, res: Response): Promise<void> {
      const cookies = req.cookies as Record<string, unknown> | undefined;
      const cookieValue = cookies?.[COOKIE_NAMES.REFRESH_TOKEN];
      const rawToken = typeof cookieValue === "string" ? cookieValue : undefined;
      try {
        const { user, accessToken, refreshToken } = await service.refresh(rawToken);
        setAuthCookies(res, { accessToken, refreshToken });
        res.status(HTTP_STATUS.OK).json({
          success: true,
          data: user
        });
      } catch (err) {
        clearAuthCookies(res);
        throw err;
      }
    },

    async logout(_req: Request, res: Response): Promise<void> {
      clearAuthCookies(res);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: null,
        message: "Signed out successfully."
      });
    },

    async me(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const user = await service.getMe(req.authUser.id);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: user
      });
    },

    async updateProfile(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const body = getValidatedBody<UpdateProfileRequest>(res);
      const user = await service.updateProfile(req.authUser.id, body);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: user,
        message: "Profile updated successfully."
      });
    },

    async updateAvatar(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const user = await service.updateAvatar(req.authUser.id, req.file);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: user,
        message: "Profile photo updated successfully."
      });
    },

    async changePassword(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const body = getValidatedBody<ChangePasswordRequest>(res);
      await service.changePassword(req.authUser.id, body);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: null,
        message: "Password changed successfully."
      });
    }
  };
}
