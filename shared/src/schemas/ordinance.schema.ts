import { z } from "zod";
import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  ORDINANCE_DELETED_FILTERS,
  ORDINANCE_SORT_OPTIONS,
  formatDocumentNumber,
  getDocumentNumberPrefix
} from "../constants/index.js";
import { documentationReportDtoSchema } from "./documentation-report.schema.js";
import {
  booleanFlagSchema,
  nullableOptionalTrimmedString,
  optionalTrimmedString,
  optionalYearString
} from "./helpers.js";

export const ordinanceSortSchema = z.enum(ORDINANCE_SORT_OPTIONS);

export const relatedOrdinanceLinkSchema = z.object({
  id: z.number().int().positive(),
  number: z.string().nullable(),
  title: z.string().nullable()
});

export const relatedOrdinanceRefSchema = relatedOrdinanceLinkSchema;

export const backofficeOrdinancesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  search: optionalTrimmedString(200),
  deleted: z.enum(ORDINANCE_DELETED_FILTERS).default("false"),
  status: optionalTrimmedString(50),
  documentType: optionalTrimmedString(50),
  sponsor: optionalTrimmedString(255),
  year: optionalYearString(),
  sort: ordinanceSortSchema.default("newest")
});

export const ordinanceSummarySchema = z.object({
  id: z.number().int().positive(),
  number: z.string().nullable(),
  title: z.string().nullable(),
  documentType: z.string().nullable(),
  status: z.string().nullable(),
  sponsor: z.string().nullable(),
  dateIssued: z.string().nullable(),
  dateEffectivity: z.string().nullable(),
  downloadCount: z.number().int().min(0),
  isDeleted: z.boolean(),
  hasFile: z.boolean(),
  fileName: z.string().nullable(),
  reportsCount: z.number().int().min(0)
});

export const ordinanceDetailSchema = z.object({
  id: z.number().int().positive(),
  number: z.string().nullable(),
  title: z.string().nullable(),
  details: z.string().nullable(),
  documentType: z.string().nullable(),
  status: z.string().nullable(),
  sponsor: z.string().nullable(),
  dateIssued: z.string().nullable(),
  dateEffectivity: z.string().nullable(),
  relatedOrdinances: z.string().nullable(),
  resolvedRelatedOrdinances: z.array(relatedOrdinanceLinkSchema),
  downloadCount: z.number().int().min(0),
  isDeleted: z.boolean(),
  hasFile: z.boolean(),
  fileName: z.string().nullable(),
  documentationReports: z.array(documentationReportDtoSchema)
});

export const createOrdinanceBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required.")
      .max(1000, "Title must not exceed 1000 characters."),
    number: z
      .string()
      .trim()
      .min(1, "Document number is required.")
      .max(50, "Document number must not exceed 50 characters."),
    documentType: z
      .string()
      .trim()
      .min(1, "Document type is required.")
      .max(50, "Document type must not exceed 50 characters."),
    status: z
      .string()
      .trim()
      .min(1, "Status is required.")
      .max(50, "Status must not exceed 50 characters."),
    dateIssued: nullableOptionalTrimmedString(255),
    dateEffectivity: nullableOptionalTrimmedString(255),
    sponsor: nullableOptionalTrimmedString(255),
    relatedOrdinances: nullableOptionalTrimmedString(5000),
    details: nullableOptionalTrimmedString(20000)
  })
  .strict()
  .superRefine((data, ctx) => {
    const prefix = getDocumentNumberPrefix(data.documentType);
    if (!prefix) return;
    const formatted = formatDocumentNumber(data.documentType, data.number);
    if (!formatted) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["number"],
        message: `Include the document number after "${prefix.trim()}".`
      });
      return;
    }
    if (formatted.length > 50) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["number"],
        message: "Document number must not exceed 50 characters."
      });
    }
  });

export const createOrdinanceSchema = createOrdinanceBodySchema;

/**
 * Strictly rejects immutable system fields (`downloadCount`, `isDeleted`).
 */
export const updateOrdinanceBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title cannot be empty.")
      .max(1000, "Title must not exceed 1000 characters.")
      .optional(),
    number: z
      .string()
      .trim()
      .min(1, "Document number cannot be empty.")
      .max(50, "Document number must not exceed 50 characters.")
      .optional(),
    documentType: z
      .string()
      .trim()
      .min(1, "Document type cannot be empty.")
      .max(50, "Document type must not exceed 50 characters.")
      .optional(),
    status: z
      .string()
      .trim()
      .min(1, "Status cannot be empty.")
      .max(50, "Status must not exceed 50 characters.")
      .optional(),
    dateIssued: nullableOptionalTrimmedString(255),
    dateEffectivity: nullableOptionalTrimmedString(255),
    sponsor: nullableOptionalTrimmedString(255),
    relatedOrdinances: nullableOptionalTrimmedString(5000),
    details: nullableOptionalTrimmedString(20000),
    removeFile: booleanFlagSchema.optional()
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!data.number || !data.documentType) return;
    const prefix = getDocumentNumberPrefix(data.documentType);
    if (!prefix) return;
    const formatted = formatDocumentNumber(data.documentType, data.number);
    if (!formatted) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["number"],
        message: `Include the document number after "${prefix.trim()}".`
      });
      return;
    }
    if (formatted.length > 50) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["number"],
        message: "Document number must not exceed 50 characters."
      });
    }
  });

export const updateOrdinanceSchema = updateOrdinanceBodySchema;

export const ordinanceDeleteResultSchema = z.object({
  id: z.number().int().positive(),
  isDeleted: z.boolean()
});

export type OrdinanceSort = z.infer<typeof ordinanceSortSchema>;
export type RelatedOrdinanceLink = z.infer<typeof relatedOrdinanceLinkSchema>;
export type RelatedOrdinanceRef = RelatedOrdinanceLink;
export type BackofficeOrdinancesQuery = z.infer<typeof backofficeOrdinancesQuerySchema>;
export type BackofficeOrdinancesQueryInput = z.input<typeof backofficeOrdinancesQuerySchema>;
export type OrdinanceSummary = z.infer<typeof ordinanceSummarySchema>;
export type OrdinanceDetail = z.infer<typeof ordinanceDetailSchema>;
export type CreateOrdinanceBody = z.infer<typeof createOrdinanceBodySchema>;
export type CreateOrdinanceInput = z.input<typeof createOrdinanceBodySchema>;
export type UpdateOrdinanceBody = z.infer<typeof updateOrdinanceBodySchema>;
export type UpdateOrdinanceInput = z.input<typeof updateOrdinanceBodySchema>;
export type OrdinanceDeleteResult = z.infer<typeof ordinanceDeleteResultSchema>;
