import { z } from "zod";
import { canonicalRoleSchema } from "../constants/roles.js";

export const passwordPolicySchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password must not exceed 128 characters.")
  .regex(/[A-Za-z]/, "Password must contain at least one letter.")
  .regex(/[0-9]/, "Password must contain at least one number.");

export const emailFieldSchema = z
  .string()
  .trim()
  .min(1, "Email is required.")
  .max(250, "Email must not exceed 250 characters.")
  .pipe(z.email("Please enter a valid email address."));

export const loginRequestSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Username is required.")
    .max(50, "Username must not exceed 50 characters."),
  password: z
    .string()
    .min(1, "Password is required.")
    .max(128, "Password must not exceed 128 characters.")
});

export const loginSchema = loginRequestSchema;

export const authUserSchema = z.object({
  id: z.number().int().positive(),
  username: z.string(),
  role: canonicalRoleSchema,
  firstName: z.string(),
  middleName: z.string(),
  lastName: z.string(),
  office: z.string(),
  email: z.string(),
  hasAvatar: z.boolean(),
  avatarUrl: z.string().nullable()
});

/**
 * Strictly rejects unknown keys (e.g., `role`, `id`, `username`, `password`) to prevent privilege escalation.
 * `middleName` defaults to `""` for MySQL `users.user_middlename NOT NULL` compatibility.
 */
export const updateProfileRequestSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(1, "First name is required.")
      .max(250, "First name must not exceed 250 characters."),
    middleName: z
      .string()
      .trim()
      .max(250, "Middle name must not exceed 250 characters.")
      .default(""),
    lastName: z
      .string()
      .trim()
      .min(1, "Last name is required.")
      .max(250, "Last name must not exceed 250 characters."),
    office: z
      .string()
      .trim()
      .min(1, "Office is required.")
      .max(250, "Office must not exceed 250 characters."),
    email: emailFieldSchema
  })
  .strict();

export const updateSelfProfileSchema = updateProfileRequestSchema;

export const changePasswordRequestSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required.")
      .max(128, "Current password must not exceed 128 characters."),
    newPassword: passwordPolicySchema
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must differ from current password.",
    path: ["newPassword"]
  });

export const changePasswordSchema = changePasswordRequestSchema;

export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type UpdateProfileRequest = z.infer<typeof updateProfileRequestSchema>;
export type UpdateProfileInput = z.input<typeof updateProfileRequestSchema>;
export type ChangePasswordRequest = z.infer<typeof changePasswordRequestSchema>;
