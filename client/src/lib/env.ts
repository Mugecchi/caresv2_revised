import { z } from "zod";

const apiUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value.startsWith("/") ||
      value.startsWith("http://") ||
      value.startsWith("https://"),
    "VITE_API_URL must be a relative path starting with '/' or an http(s) URL."
  );

function resolveApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_URL;
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return "/api/v1";
  }

  const parsed = apiUrlSchema.safeParse(raw);
  if (!parsed.success) {
    return "/api/v1";
  }

  return parsed.data.replace(/\/+$/, "");
}

function resolveApiOrigin(apiBaseUrl: string): string {
  if (apiBaseUrl.startsWith("http://") || apiBaseUrl.startsWith("https://")) {
    try {
      return new URL(apiBaseUrl).origin;
    } catch {
      return "";
    }
  }
  return "";
}

const apiBaseUrl = resolveApiBaseUrl();
const apiOrigin = resolveApiOrigin(apiBaseUrl);

export const env = {
  apiBaseUrl,
  apiOrigin,
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD
} as const;

/**
 * Builds a full URL for an API endpoint relative to `env.apiBaseUrl` (e.g. "/public/ordinances/1/download").
 * Also resolves already-prefixed paths like "/api/v1/users/1/avatar" cleanly against `env.apiOrigin`.
 */
export function buildApiUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (normalizedPath.startsWith("/api/")) {
    return env.apiOrigin ? `${env.apiOrigin}${normalizedPath}` : normalizedPath;
  }

  return `${env.apiBaseUrl}${normalizedPath}`;
}
