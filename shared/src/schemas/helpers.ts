import { z } from "zod";

/**
 * Parses optional trimmed string query parameters, normalizing empty or whitespace-only
 * query strings (e.g. `?search=`) to `undefined`.
 */
export function optionalTrimmedString(maxLength: number) {
  return z.preprocess(
    (val) => {
      if (typeof val === "string") {
        const trimmed = val.trim();
        return trimmed.length === 0 ? undefined : trimmed;
      }
      return val;
    },
    z.string().max(maxLength).optional()
  );
}

/**
 * Parses an optional 4-digit year query parameter (`YYYY`), normalizing empty strings to `undefined`.
 */
export function optionalYearString() {
  return z.preprocess(
    (val) => {
      if (typeof val === "string") {
        const trimmed = val.trim();
        return trimmed.length === 0 ? undefined : trimmed;
      }
      return val;
    },
    z.string().regex(/^\d{4}$/, "Year must be a 4-digit number.").optional()
  );
}

/**
 * Parses an optional positive integer query parameter, normalizing empty/null values to `undefined`.
 */
export function optionalPositiveInt() {
  return z.preprocess(
    (val) => {
      if (val === "" || val === null || val === undefined) {
        return undefined;
      }
      return val;
    },
    z.coerce.number().int().positive().optional()
  );
}

/**
 * Parses optional nullable text body fields, trimming whitespace and converting empty strings to `null`
 * while keeping `undefined` as omitted (safe for both `POST` and partial `PATCH` payloads).
 */
export function nullableOptionalTrimmedString(maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength)
    .transform((val): string | null => (val.length === 0 ? null : val))
    .nullable()
    .optional();
}

/**
 * Accepts booleans or multipart string flags (`"true"`, `"false"`, `"1"`, `"0"`).
 */
export const booleanFlagSchema = z.union([
  z.boolean(),
  z.enum(["true", "false", "1", "0"]).transform((val) => val === "true" || val === "1")
]);
