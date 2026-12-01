import { z } from "zod";
import {
  downloadQuerySchema,
  idParamSchema,
  paginationMetaSchema,
  type DownloadQuery,
  type IdParam,
  type PaginationMeta
} from "./pagination.schema.js";

export { downloadQuerySchema, idParamSchema };
export type { DownloadQuery, IdParam };

export const apiSuccessSchema = z.object({
  success: z.literal(true),
  message: z.string().optional(),
  data: z.unknown().optional()
});

export const apiErrorSchema = z.object({
  success: z.literal(false),
  message: z.string(),
  errors: z.record(z.string(), z.array(z.string())).optional()
});

export function createApiSuccessSchema<T extends z.ZodType>(dataSchema: T) {
  return z.object({
    success: z.literal(true),
    message: z.string().optional(),
    data: dataSchema
  });
}

export function createPaginatedResponseSchema<T extends z.ZodType>(itemSchema: T) {
  return z.object({
    success: z.literal(true),
    data: z.array(itemSchema),
    pagination: paginationMetaSchema,
    message: z.string().optional()
  });
}

export interface ApiSuccessResponse<T = unknown> {
  success: true;
  data: T;
  message?: string;
}

export type ApiSuccess<T = unknown> = ApiSuccessResponse<T>;

export interface ApiPaginatedResponse<T> {
  success: true;
  data: T[];
  pagination: PaginationMeta;
  message?: string;
}

export type ApiPaginated<T> = ApiPaginatedResponse<T>;

export type ApiErrorResponse = z.infer<typeof apiErrorSchema>;
export type ApiError = ApiErrorResponse;
