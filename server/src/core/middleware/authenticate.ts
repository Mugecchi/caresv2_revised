import type { NextFunction, Request, Response } from "express";
import { COOKIE_NAMES } from "@repo/shared";
import { UnauthorizedError } from "../errors/app-error.js";
import { verifyAccessToken } from "../utils/jwt.js";

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const rawToken = cookies?.[COOKIE_NAMES.ACCESS_TOKEN];

  if (typeof rawToken !== "string" || rawToken.length === 0) {
    next(new UnauthorizedError("Authentication required."));
    return;
  }

  const payload = verifyAccessToken(rawToken);
  if (!payload) {
    next(new UnauthorizedError("Invalid or expired session token."));
    return;
  }

  req.authUser = {
    id: payload.sub,
    username: payload.username,
    role: payload.role
  };

  next();
}
