import { z } from "zod";
import {
  BACKOFFICE_LIST_DEFAULT_PAGE_SIZE,
  DEFAULT_PAGE,
  MAX_PAGE_SIZE
} from "../constants/index.js";
import {
  nullableOptionalTrimmedString,
  optionalTrimmedString
} from "./helpers.js";

export const sponsorsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE)
    .default(BACKOFFICE_LIST_DEFAULT_PAGE_SIZE),
  search: optionalTrimmedString(200),
  active: z.enum(["true", "false", "all"]).default("all")
});

export const sponsorQuerySchema = sponsorsQuerySchema;

export const sponsorDtoSchema = z.object({
  sponsorId: z.number().int().positive(),
  sponsorName: z.string(),
  title: z.string().nullable(),
  isActive: z.boolean()
});

export const sponsorSchema = sponsorDtoSchema;

export const createSponsorBodySchema = z.object({
  sponsorName: z
    .string()
    .trim()
    .min(1, "Sponsor name is required.")
    .max(255, "Sponsor name must not exceed 255 characters."),
  title: nullableOptionalTrimmedString(255),
  isActive: z.boolean().default(true)
});

export const createSponsorSchema = createSponsorBodySchema;

export const updateSponsorBodySchema = z.object({
  sponsorName: z
    .string()
    .trim()
    .min(1, "Sponsor name cannot be empty.")
    .max(255, "Sponsor name must not exceed 255 characters.")
    .optional(),
  title: nullableOptionalTrimmedString(255),
  isActive: z.boolean().optional()
});

export const updateSponsorSchema = updateSponsorBodySchema;

export const toggleSponsorStatusBodySchema = z.object({
  isActive: z.boolean()
});

export const toggleSponsorStatusSchema = toggleSponsorStatusBodySchema;

export type SponsorsQuery = z.infer<typeof sponsorsQuerySchema>;
export type SponsorsQueryInput = z.input<typeof sponsorsQuerySchema>;
export type SponsorDto = z.infer<typeof sponsorDtoSchema>;
export type Sponsor = SponsorDto;
export type CreateSponsorBody = z.infer<typeof createSponsorBodySchema>;
export type CreateSponsorInput = z.input<typeof createSponsorBodySchema>;
export type UpdateSponsorBody = z.infer<typeof updateSponsorBodySchema>;
export type UpdateSponsorInput = z.input<typeof updateSponsorBodySchema>;
export type ToggleSponsorStatusBody = z.infer<typeof toggleSponsorStatusBodySchema>;
