import { buildApiUrl } from "@/lib/env";

const integerFormatter = new Intl.NumberFormat("en-US");

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric"
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit"
});

const ISO_DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function formatNumber(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "0";
  }
  return integerFormatter.format(value);
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes < 0) {
    return "0 B";
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  }
  const mb = kb / 1024;
  if (mb < 1024) {
    return `${mb.toFixed(mb >= 100 ? 0 : 1)} MB`;
  }
  const gb = mb / 1024;
  return `${gb.toFixed(1)} GB`;
}

/**
 * Formats an ISO-8601 timestamp cleanly for UI display while returning a clear fallback for legacy NULL values.
 */
export function formatDateTime(
  value: string | null | undefined,
  fallback = "Unknown timestamp"
): string {
  if (!value || value.trim().length === 0) {
    return fallback;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value.trim();
  }

  return dateTimeFormatter.format(parsed);
}

/**
 * Displays legacy production date strings (such as "May 12, 2023") verbatim while formatting clean ISO dates (YYYY-MM-DD).
 */
export function formatLegacyDate(
  value: string | null | undefined,
  fallback = "Date not specified"
): string {
  if (!value || value.trim().length === 0) {
    return fallback;
  }

  const trimmed = value.trim();
  const isoMatch = ISO_DATE_ONLY_REGEX.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const localDate = new Date(year, month, day);
    if (!Number.isNaN(localDate.getTime())) {
      return dateFormatter.format(localDate);
    }
  }

  return trimmed;
}

export interface PersonNameParts {
  firstName?: string | null;
  middleName?: string | null;
  lastName?: string | null;
  username?: string | null;
}

export function formatFullName(person: PersonNameParts): string;
export function formatFullName(
  firstName: string | null | undefined,
  middleName?: string | null,
  lastName?: string | null
): string;
export function formatFullName(
  personOrFirstName: PersonNameParts | string | null | undefined,
  middleName?: string | null,
  lastName?: string | null
): string {
  const isObject =
    typeof personOrFirstName === "object" && personOrFirstName !== null;

  const first = isObject ? personOrFirstName.firstName : personOrFirstName;
  const middle = isObject ? personOrFirstName.middleName : middleName;
  const last = isObject ? personOrFirstName.lastName : lastName;
  const username = isObject ? personOrFirstName.username : undefined;

  const parts = [first, middle, last]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter((part) => part.length > 0);

  if (parts.length > 0) {
    return parts.join(" ");
  }

  const cleanUsername = typeof username === "string" ? username.trim() : "";
  return cleanUsername.length > 0 ? cleanUsername : "";
}

export function getInitials(person: PersonNameParts): string;
export function getInitials(
  firstName: string | null | undefined,
  lastName?: string | null,
  fallback?: string
): string;
export function getInitials(
  personOrFirstName: PersonNameParts | string | null | undefined,
  lastName?: string | null,
  fallback = "U"
): string {
  const isObject =
    typeof personOrFirstName === "object" && personOrFirstName !== null;

  const first = (isObject ? personOrFirstName.firstName : personOrFirstName)?.trim() ?? "";
  const last = (isObject ? personOrFirstName.lastName : lastName)?.trim() ?? "";
  const username = isObject ? personOrFirstName.username?.trim() ?? "" : "";

  if (first.length > 0 && last.length > 0) {
    return `${first[0]}${last[0]}`.toUpperCase();
  }

  if (first.length > 0) {
    return first.slice(0, 2).toUpperCase();
  }

  if (username.length > 0) {
    return username.slice(0, 2).toUpperCase();
  }

  return fallback;
}

export function resolveApiAssetUrl(
  assetPath: string | null | undefined,
  cacheBust?: string | number
): string | null {
  if (!assetPath || assetPath.trim().length === 0) {
    return null;
  }
  const url = buildApiUrl(assetPath.trim());
  if (cacheBust === undefined) {
    return url;
  }
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}v=${encodeURIComponent(String(cacheBust))}`;
}

export const buildAvatarUrl = resolveApiAssetUrl;

export const formatLegislativeDate = formatLegacyDate;
export const formatTimestamp = formatDateTime;

export function buildPublicOrdinanceDownloadUrl(id: number, inline = false): string {
  return buildApiUrl(`/public/ordinances/${id}/download${inline ? "?inline=1" : ""}`);
}

export function buildPublicReportDownloadUrl(id: number, inline = false): string {
  return buildApiUrl(`/public/documentation-reports/${id}/download${inline ? "?inline=1" : ""}`);
}

export function buildBackofficeOrdinanceFileUrl(id: number, inline = false): string {
  return buildApiUrl(`/ordinances/${id}/file${inline ? "?inline=1" : ""}`);
}

export function buildBackofficeReportFileUrl(id: number, inline = false): string {
  return buildApiUrl(`/documentation-reports/${id}/file${inline ? "?inline=1" : ""}`);
}

export function isInlinePreviewableFile(fileName: string | null | undefined): boolean {
  return getPreviewKind(fileName) !== null;
}

export function getFileExtension(fileName: string | null | undefined): string {
  if (!fileName) {
    return "";
  }
  const trimmed = fileName.trim();
  const dotIndex = trimmed.lastIndexOf(".");
  if (dotIndex <= 0 || dotIndex === trimmed.length - 1) {
    return "";
  }
  return trimmed.slice(dotIndex).toLowerCase();
}

export function getPreviewKind(fileName: string | null | undefined): "pdf" | "image" | null {
  const ext = getFileExtension(fileName);
  if (ext === ".pdf") {
    return "pdf";
  }
  if (ext === ".png" || ext === ".jpg" || ext === ".jpeg" || ext === ".webp") {
    return "image";
  }
  return null;
}

export function formatShortChartDate(rawDate: string): string {
  const isoMatch = ISO_DATE_ONLY_REGEX.exec(rawDate.trim());
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const date = new Date(year, month, day);
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric"
      }).format(date);
    }
  }
  return rawDate;
}
