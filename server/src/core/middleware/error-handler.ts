import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { HTTP_STATUS } from "@repo/shared";
import { env } from "../../config/env.js";
import { AppError } from "../errors/app-error.js";
import { logger } from "../logging/logger.js";

interface PrismaLikeError {
  code?: unknown;
  meta?: unknown;
}

function getPrismaCode(err: unknown): string | null {
  if (typeof err === "object" && err !== null && "code" in err) {
    const code = (err as PrismaLikeError).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  void next;
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {})
    });
    return;
  }

  if (err instanceof ZodError) {
    const fieldErrors = err.flatten().fieldErrors as Record<string, string[]>;
    res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      message: "Validation failed.",
      errors: fieldErrors
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(HTTP_STATUS.PAYLOAD_TOO_LARGE).json({
        success: false,
        message: "Uploaded file exceeds the maximum allowed size."
      });
      return;
    }
    res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      message: `File upload error: ${err.message}`
    });
    return;
  }

  const prismaCode = getPrismaCode(err);
  if (prismaCode === "P2002") {
    res.status(HTTP_STATUS.CONFLICT).json({
      success: false,
      message: "A record with this unique value already exists."
    });
    return;
  }
  if (prismaCode === "P2025") {
    res.status(HTTP_STATUS.NOT_FOUND).json({
      success: false,
      message: "Requested record was not found."
    });
    return;
  }
  if (prismaCode === "P2003") {
    res.status(HTTP_STATUS.CONFLICT).json({
      success: false,
      message: "Operation violates a referential integrity constraint."
    });
    return;
  }

  logger.error("unhandled_error", {
    method: req.method,
    path: req.originalUrl,
    error: err instanceof Error ? err.message : String(err),
    stack: env.NODE_ENV === "development" && err instanceof Error ? err.stack : undefined
  });

  res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
    success: false,
    message:
      env.NODE_ENV === "development" && err instanceof Error
        ? err.message
        : "An unexpected internal error occurred."
  });
}
