import type { NextFunction, Request, Response } from "express";
import { logger } from "../logging/logger.js";

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  res.on("finish", () => {
    logger.info("http_request", {
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Date.now() - start,
      actorId: req.authUser?.id ?? null
    });
  });
  next();
}
