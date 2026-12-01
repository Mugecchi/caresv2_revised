import type { OcrExtractResponse } from "@repo/shared";
import type { DbClient } from "../../core/database/index.js";
import { BadRequestError } from "../../core/errors/app-error.js";
import { parseLegislativeDocument } from "./legislative-parser.js";
import { extractDocumentText } from "./ocr-engine.js";

export class OcrService {
  constructor(private readonly db: DbClient) {}

  async extractFromUpload(
    file: Express.Multer.File | undefined
  ): Promise<OcrExtractResponse> {
    if (!file) {
      throw new BadRequestError("Please upload a PDF or image file to scan.");
    }

    const [rawResult, sponsors] = await Promise.all([
      extractDocumentText(file),
      this.db.sponsor.findMany({
        select: { sponsor_name: true }
      })
    ]);

    const fields = parseLegislativeDocument(rawResult.text, {
      fileName: file.originalname,
      knownSponsors: sponsors.map((s) => s.sponsor_name)
    });

    const extractedFieldCount = Object.values(fields).filter(
      (value) => typeof value === "string" && value.trim().length > 0
    ).length;

    return {
      method: rawResult.method,
      pagesProcessed: rawResult.pagesProcessed,
      totalPages: rawResult.totalPages,
      rawText: rawResult.text.slice(0, 30_000),
      fields,
      extractedFieldCount,
      warnings: rawResult.warnings
    };
  }
}
