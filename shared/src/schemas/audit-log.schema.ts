import { z } from "zod";
import {
  BACKOFFICE_LIST_DEFAULT_PAGE_SIZE,
  DEFAULT_PAGE,
  MAX_PAGE_SIZE
} from "../constants/index.js";
import { optionalPositiveInt, optionalTrimmedString } from "./helpers.js";

const optionalDateFilterSchema = z.preprocess(
  (val) => {
    if (typeof val === "string") {
      const trimmed = val.trim();
      return trimmed.length === 0 ? undefined : trimmed;
    }
    return val;
  },
  z
    .union([
      z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD or ISO-8601 format."),
      z.iso.datetime({ offset: true })
    ])
    .optional()
);

export const auditLogsFilterSchema = z.object({
  search: optionalTrimmedString(200),
  userId: optionalPositiveInt(),
  ordinanceId: optionalPositiveInt(),
  dateFrom: optionalDateFilterSchema,
  dateTo: optionalDateFilterSchema,
  includeArchived: z.enum(["true", "false"]).default("false")
});

export const auditLogsExportQuerySchema = auditLogsFilterSchema;

export const auditLogsQuerySchema = auditLogsFilterSchema.extend({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE)
    .default(BACKOFFICE_LIST_DEFAULT_PAGE_SIZE)
});

export const auditLogQuerySchema = auditLogsQuerySchema;

export const auditLogActorSchema = z.object({
  id: z.number().int().positive(),
  username: z.string(),
  fullName: z.string()
});

export const auditLogOrdinanceRefSchema = z.object({
  id: z.number().int().positive(),
  number: z.string().nullable(),
  title: z.string().nullable()
});

export const auditLogDtoSchema = z.object({
  id: z.number().int().positive(),
  userId: z.number().int().positive().nullable(),
  actor: auditLogActorSchema.nullable(),
  ordinanceId: z.number().int().positive().nullable(),
  ordinance: auditLogOrdinanceRefSchema.nullable(),
  action: z.string().nullable(),
  timestamp: z.string().nullable(),
  deletedAt: z.string().nullable()
});

export const auditLogSchema = auditLogDtoSchema;

export type AuditLogsExportQuery = z.infer<typeof auditLogsExportQuerySchema>;
export type AuditLogsExportQueryInput = z.input<typeof auditLogsExportQuerySchema>;
export type AuditLogsQuery = z.infer<typeof auditLogsQuerySchema>;
export type AuditLogsQueryInput = z.input<typeof auditLogsQuerySchema>;
export type AuditLogActor = z.infer<typeof auditLogActorSchema>;
export type AuditLogOrdinanceRef = z.infer<typeof auditLogOrdinanceRefSchema>;
export type AuditLogDto = z.infer<typeof auditLogDtoSchema>;
export type AuditLog = AuditLogDto;
