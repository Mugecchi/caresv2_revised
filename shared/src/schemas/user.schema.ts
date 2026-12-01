import { z } from "zod";
import {
  BACKOFFICE_LIST_DEFAULT_PAGE_SIZE,
  DEFAULT_PAGE,
  MAX_PAGE_SIZE
} from "../constants/index.js";
import { canonicalRoleSchema } from "../constants/roles.js";
import { emailFieldSchema, passwordPolicySchema } from "./auth.schema.js";
import { booleanFlagSchema, optionalTrimmedString } from "./helpers.js";

export const usernameFieldSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters.")
  .max(50, "Username must not exceed 50 characters.")
  .regex(
    /^[a-zA-Z0-9._-]+$/,
    "Username may only contain letters, numbers, dots, underscores, and hyphens."
  );

export const usersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE)
    .default(BACKOFFICE_LIST_DEFAULT_PAGE_SIZE),
  search: optionalTrimmedString(200),
  role: z.enum(["admin", "staff", "all"]).default("all")
});

export const userQuerySchema = usersQuerySchema;

export const userDtoSchema = z.object({
  id: z.number().int().positive(),
  username: z.string(),
  role: canonicalRoleSchema.nullable(),
  firstName: z.string(),
  middleName: z.string(),
  lastName: z.string(),
  office: z.string(),
  email: z.string(),
  hasAvatar: z.boolean(),
  avatarUrl: z.string().nullable()
});

export const userSummarySchema = userDtoSchema;

/**
 * `middleName` defaults to `""` to satisfy MySQL `users.user_middlename VARCHAR(250) NOT NULL`.
 */
export const createUserBodySchema = z.object({
  username: usernameFieldSchema,
  password: passwordPolicySchema,
  role: canonicalRoleSchema,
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
});

export const createUserSchema = createUserBodySchema;

export const updateUserBodySchema = z
  .object({
    username: usernameFieldSchema.optional(),
    role: canonicalRoleSchema.optional(),
    firstName: z
      .string()
      .trim()
      .min(1, "First name cannot be empty.")
      .max(250, "First name must not exceed 250 characters.")
      .optional(),
    middleName: z
      .string()
      .trim()
      .max(250, "Middle name must not exceed 250 characters.")
      .optional(),
    lastName: z
      .string()
      .trim()
      .min(1, "Last name cannot be empty.")
      .max(250, "Last name must not exceed 250 characters.")
      .optional(),
    office: z
      .string()
      .trim()
      .min(1, "Office cannot be empty.")
      .max(250, "Office must not exceed 250 characters.")
      .optional(),
    email: emailFieldSchema.optional(),
    removeAvatar: booleanFlagSchema.optional()
  })
  .strict();

export const updateUserSchema = updateUserBodySchema;

export const adminResetPasswordBodySchema = z.object({
  newPassword: passwordPolicySchema
});

export const resetUserPasswordSchema = adminResetPasswordBodySchema;

export type UsersQuery = z.infer<typeof usersQuerySchema>;
export type UsersQueryInput = z.input<typeof usersQuerySchema>;
export type UserDto = z.infer<typeof userDtoSchema>;
export type UserSummary = UserDto;
export type CreateUserBody = z.infer<typeof createUserBodySchema>;
export type CreateUserInput = z.input<typeof createUserBodySchema>;
export type UpdateUserBody = z.infer<typeof updateUserBodySchema>;
export type UpdateUserInput = z.input<typeof updateUserBodySchema>;
export type AdminResetPasswordBody = z.infer<typeof adminResetPasswordBodySchema>;
export type ResetUserPasswordBody = AdminResetPasswordBody;
