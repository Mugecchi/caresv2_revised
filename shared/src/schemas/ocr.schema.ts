import { z } from "zod";

export const ocrExtractedFieldsSchema = z.object({
  title: z.string().nullable(),
  number: z.string().nullable(),
  documentType: z.string().nullable(),
  status: z.string().nullable(),
  dateIssued: z.string().nullable(),
  dateEffectivity: z.string().nullable(),
  sponsor: z.string().nullable(),
  relatedOrdinances: z.string().nullable(),
  details: z.string().nullable()
});

export const ocrExtractResponseSchema = z.object({
  method: z.enum(["pdf-text", "tesseract-ocr", "image-ocr"]),
  pagesProcessed: z.number().int().min(1),
  totalPages: z.number().int().min(1),
  rawText: z.string(),
  fields: ocrExtractedFieldsSchema,
  extractedFieldCount: z.number().int().min(0),
  warnings: z.array(z.string())
});

export type OcrExtractedFields = z.infer<typeof ocrExtractedFieldsSchema>;
export type OcrExtractResponse = z.infer<typeof ocrExtractResponseSchema>;
