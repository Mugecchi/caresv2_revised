import { z } from "zod";
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "../constants/index.js";
import { optionalTrimmedString } from "./helpers.js";

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  search: optionalTrimmedString(200)
});

export const paginationMetaSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(0)
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive("ID must be a positive integer.")
});

export const ordinanceIdParamSchema = z.object({
  ordinanceId: z.coerce.number().int().positive("Ordinance ID must be a positive integer.")
});

export const sponsorIdParamSchema = z.object({
  sponsorId: z.coerce.number().int().positive("Sponsor ID must be a positive integer.")
});

export const downloadQuerySchema = z.object({
  inline: z.enum(["0", "1", "true", "false"]).optional()
});

export function isInlineDownload(inline?: "0" | "1" | "true" | "false"): boolean {
  return inline === "1" || inline === "true";
}

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type PaginationQueryInput = z.input<typeof paginationQuerySchema>;
export type PaginationMeta = z.infer<typeof paginationMetaSchema>;
export type IdParam = z.infer<typeof idParamSchema>;
export type OrdinanceIdParam = z.infer<typeof ordinanceIdParamSchema>;
export type SponsorIdParam = z.infer<typeof sponsorIdParamSchema>;
export type DownloadQuery = z.infer<typeof downloadQuerySchema>;
