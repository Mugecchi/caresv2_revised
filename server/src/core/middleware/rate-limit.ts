import type { RequestHandler } from "express";
import rateLimit from "express-rate-limit";
import { HTTP_STATUS } from "@repo/shared";

export interface RateLimiters {
  authLogin: RequestHandler;
  authRefresh: RequestHandler;
  publicRead: RequestHandler;
  publicDownload: RequestHandler;
  publicVisit: RequestHandler;
  backofficeMutation: RequestHandler;
  fileUpload: RequestHandler;
}

const passThrough: RequestHandler = (_req, _res, next) => {
  next();
};

function makeLimiter(windowMs: number, limit: number, message: string): RequestHandler {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
        success: false,
        message
      });
    }
  });
}

export function createRateLimiters(disabled = false): RateLimiters {
  if (disabled) {
    return {
      authLogin: passThrough,
      authRefresh: passThrough,
      publicRead: passThrough,
      publicDownload: passThrough,
      publicVisit: passThrough,
      backofficeMutation: passThrough,
      fileUpload: passThrough
    };
  }

  return {
    authLogin: makeLimiter(
      15 * 60 * 1000,
      10,
      "Too many login attempts. Please wait 15 minutes before trying again."
    ),
    authRefresh: makeLimiter(
      15 * 60 * 1000,
      30,
      "Too many session refresh requests. Please try again shortly."
    ),
    publicRead: makeLimiter(
      60 * 1000,
      120,
      "Too many requests. Please slow down."
    ),
    publicDownload: makeLimiter(
      60 * 1000,
      30,
      "Download rate limit reached. Please wait a minute before downloading more files."
    ),
    publicVisit: makeLimiter(
      60 * 1000,
      20,
      "Visit telemetry rate limit reached."
    ),
    backofficeMutation: makeLimiter(
      60 * 1000,
      60,
      "Too many write requests. Please wait a moment."
    ),
    fileUpload: makeLimiter(
      60 * 1000,
      20,
      "Upload rate limit reached. Please wait before uploading more files."
    )
  };
}
