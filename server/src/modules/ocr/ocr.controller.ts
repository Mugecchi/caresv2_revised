import type { Request, Response } from "express";
import { HTTP_STATUS } from "@repo/shared";
import type { OcrService } from "./ocr.service.js";

export function createOcrController(service: OcrService) {
  return {
    async extract(req: Request, res: Response): Promise<void> {
      const result = await service.extractFromUpload(req.file);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: result,
        message: `Extracted ${result.extractedFieldCount} field(s) from document.`
      });
    }
  };
}
