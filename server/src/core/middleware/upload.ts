import type { RequestHandler } from "express";
import multer from "multer";
import { UPLOAD_LIMITS } from "@repo/shared";

const storage = multer.memoryStorage();

export const uploadOrdinanceFile: RequestHandler = multer({
  storage,
  limits: {
    fileSize: UPLOAD_LIMITS.ORDINANCE_MAX_BYTES,
    files: 1
  }
}).single("file");

export const uploadReportFile: RequestHandler = multer({
  storage,
  limits: {
    fileSize: UPLOAD_LIMITS.REPORT_MAX_BYTES,
    files: 1
  }
}).single("file");

export const uploadAvatarFile: RequestHandler = multer({
  storage,
  limits: {
    fileSize: UPLOAD_LIMITS.AVATAR_MAX_BYTES,
    files: 1
  }
}).single("avatar");
