import { z } from "zod";

export const CANONICAL_ROLES = ["admin", "staff"] as const;

export const canonicalRoleSchema = z.enum(CANONICAL_ROLES);

export type CanonicalRole = z.infer<typeof canonicalRoleSchema>;

export const ADMIN_ROLE_ALIASES = [
  "admin",
  "administrator",
  "superadmin",
  "super_admin",
  "system admin"
] as const;

export const STAFF_ROLE_ALIASES = [
  "staff",
  "user",
  "encoder",
  "editor",
  "clerk",
  "member"
] as const;

export const ROLE_ALIASES = {
  admin: ADMIN_ROLE_ALIASES,
  staff: STAFF_ROLE_ALIASES
} as const;

const ROLE_NORMALIZATION_MAP: Readonly<Record<string, CanonicalRole>> = {
  admin: "admin",
  administrator: "admin",
  superadmin: "admin",
  super_admin: "admin",
  "system admin": "admin",
  staff: "staff",
  user: "staff",
  encoder: "staff",
  editor: "staff",
  clerk: "staff",
  member: "staff"
};

/**
 * Normalizes legacy production `users.role` values into canonical runtime roles.
 * Fail-closed: returns `null` for empty, missing, or unrecognized role strings.
 */
export function normalizeUserRole(rawRole: string | null | undefined): CanonicalRole | null {
  if (typeof rawRole !== "string") {
    return null;
  }

  const normalized = rawRole.trim().toLowerCase();
  if (normalized.length === 0) {
    return null;
  }

  return ROLE_NORMALIZATION_MAP[normalized] ?? null;
}
