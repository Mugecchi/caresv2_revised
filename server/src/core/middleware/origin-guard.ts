import type { NextFunction, Request, Response } from "express";
import { ForbiddenError } from "../errors/app-error.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF defense-in-depth for cookie-authenticated state-changing requests (`SR-04`).
 * When an Origin or Referer header is sent by a browser, it must match the configured CLIENT_URL origin.
 */
export function createOriginGuard(clientUrl: string) {
  let allowedOrigin: string;
  try {
    allowedOrigin = new URL(clientUrl).origin;
  } catch {
    allowedOrigin = clientUrl;
  }

  return (req: Request, _res: Response, next: NextFunction): void => {
    if (SAFE_METHODS.has(req.method.toUpperCase())) {
      next();
      return;
    }

    const origin = req.headers.origin;
    if (typeof origin === "string" && origin.length > 0) {
      if (origin !== allowedOrigin) {
        next(new ForbiddenError("Cross-origin request rejected."));
        return;
      }
      next();
      return;
    }

    const referer = req.headers.referer;
    if (typeof referer === "string" && referer.length > 0) {
      try {
        const refererOrigin = new URL(referer).origin;
        if (refererOrigin !== allowedOrigin) {
          next(new ForbiddenError("Cross-origin referer rejected."));
          return;
        }
      } catch {
        next(new ForbiddenError("Malformed referer header."));
        return;
      }
    }

    next();
  };
}
