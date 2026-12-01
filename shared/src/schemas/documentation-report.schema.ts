import { z } from "zod";

export const documentationReportDtoSchema = z.object({
  id: z.number().int().positive(),
  ordinanceId: z.number().int().positive().nullable(),
  relatedDocuments: z.string().nullable(),
  hasFile: z.boolean(),
  fileName: z.string().nullable(),
  fileExtension: z.string().nullable()
});

export const documentationReportSchema = documentationReportDtoSchema;

export const createDocumentationReportBodySchema = z.object({
  relatedDocuments: z
    .string()
    .trim()
    .min(1, "Document description is required.")
    .max(500, "Document description must not exceed 500 characters.")
});

export const createDocumentationReportSchema = createDocumentationReportBodySchema;

export const updateDocumentationReportBodySchema = z.object({
  relatedDocuments: z
    .string()
    .trim()
    .min(1, "Document description cannot be empty.")
    .max(500, "Document description must not exceed 500 characters.")
    .optional()
});

export const updateDocumentationReportSchema = updateDocumentationReportBodySchema;

export type DocumentationReportDto = z.infer<typeof documentationReportDtoSchema>;
export type DocumentationReport = DocumentationReportDto;
export type CreateDocumentationReportBody = z.infer<typeof createDocumentationReportBodySchema>;
export type UpdateDocumentationReportBody = z.infer<typeof updateDocumentationReportBodySchema>;
