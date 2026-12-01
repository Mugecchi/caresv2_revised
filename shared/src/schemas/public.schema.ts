import { z } from "zod";
import {
  DEFAULT_PAGE,
  PUBLIC_DEFAULT_PAGE_SIZE,
  PUBLIC_MAX_PAGE_SIZE
} from "../constants/index.js";
import { documentationReportDtoSchema } from "./documentation-report.schema.js";
import { optionalTrimmedString, optionalYearString } from "./helpers.js";
import {
  ordinanceSortSchema,
  relatedOrdinanceLinkSchema
} from "./ordinance.schema.js";

export const publicOrdinancesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(PUBLIC_MAX_PAGE_SIZE)
    .default(PUBLIC_DEFAULT_PAGE_SIZE),
  search: optionalTrimmedString(200),
  status: optionalTrimmedString(50),
  documentType: optionalTrimmedString(50),
  sponsor: optionalTrimmedString(255),
  year: optionalYearString(),
  sort: ordinanceSortSchema.default("newest")
});

export const publicOrdinanceFacetsSchema = z.object({
  statuses: z.array(z.string()),
  documentTypes: z.array(z.string()),
  sponsors: z.array(z.string()),
  years: z.array(z.string())
});

export const publicFiltersResponseSchema = publicOrdinanceFacetsSchema;

export const publicOrdinanceListItemSchema = z.object({
  id: z.number().int().positive(),
  number: z.string().nullable(),
  title: z.string().nullable(),
  documentType: z.string().nullable(),
  status: z.string().nullable(),
  sponsor: z.string().nullable(),
  dateIssued: z.string().nullable(),
  dateEffectivity: z.string().nullable(),
  downloadCount: z.number().int().min(0),
  hasFile: z.boolean(),
  fileName: z.string().nullable(),
  reportsCount: z.number().int().min(0)
});

export const publicOrdinanceDetailSchema = z.object({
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
  hasFile: z.boolean(),
  fileName: z.string().nullable(),
  documentationReports: z.array(documentationReportDtoSchema)
});

export const visitRecordResponseSchema = z.object({
  recorded: z.boolean()
});

export type PublicOrdinancesQuery = z.infer<typeof publicOrdinancesQuerySchema>;
export type PublicOrdinancesQueryInput = z.input<typeof publicOrdinancesQuerySchema>;
export type PublicOrdinanceFacets = z.infer<typeof publicOrdinanceFacetsSchema>;
export type PublicFiltersResponse = PublicOrdinanceFacets;
export type PublicOrdinanceListItem = z.infer<typeof publicOrdinanceListItemSchema>;
export type PublicOrdinanceDetail = z.infer<typeof publicOrdinanceDetailSchema>;
export type VisitRecordResponse = z.infer<typeof visitRecordResponseSchema>;
