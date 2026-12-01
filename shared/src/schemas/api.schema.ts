import { z } from "zod";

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

export type ApiSuccess = z.infer<typeof apiSuccessSchema>;
export type ApiError = z.infer<typeof apiErrorSchema>;
