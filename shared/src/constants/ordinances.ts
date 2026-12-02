export const ORDINANCE_SORT_OPTIONS = [
  "newest",
  "oldest",
  "number_asc",
  "number_desc",
  "most_downloaded"
] as const;

export type OrdinanceSortOption = (typeof ORDINANCE_SORT_OPTIONS)[number];

export const ORDINANCE_DELETED_FILTERS = ["false", "true", "all"] as const;

export type OrdinanceDeletedFilter = (typeof ORDINANCE_DELETED_FILTERS)[number];

export const COMMON_ORDINANCE_STATUSES = [
  "Approved",
  "Enacted",
  "Pending",
  "Amended",
  "Repealed",
  "Draft"
] as const;

export const COMMON_DOCUMENT_TYPES = [
  "Ordinance",
  "Executive Order",
  "Memo",
  "Resolution",
  "Endorsement",
  "Contract of Service",
  "Office Order"
] as const;

export const DOCUMENT_NUMBER_PREFIXES: Readonly<Record<string, string>> = {
  "Executive Order": "EO no. ",
  "Office Order": "OO no. "
};

export function isMemoDocumentType(documentType: string | null | undefined): boolean {
  if (!documentType) return false;
  const normalized = documentType.trim().toLowerCase();
  return normalized === "memo" || normalized === "memorandum";
}

export function getDocumentNumberPrefix(
  documentType: string | null | undefined
): string | null {
  if (!documentType) return null;
  const normalized = documentType.trim().toLowerCase();
  if (normalized === "executive order") return "EO no. ";
  if (normalized === "office order") return "OO no. ";
  return null;
}

/**
 * Strips leading Executive Order / Office Order prefixes so raw numbers or
 * differently-cased variants can be normalized cleanly.
 */
export function stripKnownOrderPrefix(rawNumber: string): string {
  return rawNumber
    .trim()
    .replace(
      /^(?:executive\s+order|office\s+order|e\.?\s*o\.?|o\.?\s*o\.?)(?:(?:\s*(?:no\.?|#)\s*)|\s+|$)/i,
      ""
    )
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Canonicalizes a document number according to its document type:
 * - Executive Order -> "EO no. <number>" (e.g. "EO no. 2026-001")
 * - Office Order    -> "OO no. <number>" (e.g. "OO no. 2026-001")
 * - Memo / others   -> trimmed as-is (Memo may be just the year, e.g. "2026")
 */
export function formatDocumentNumber(
  documentType: string | null | undefined,
  rawNumber: string
): string {
  const collapsed = rawNumber.trim().replace(/\s+/g, " ");
  if (!collapsed) return "";

  const prefix = getDocumentNumberPrefix(documentType);
  if (!prefix) {
    return collapsed;
  }

  const core = stripKnownOrderPrefix(collapsed);
  if (!core) {
    return "";
  }
  return `${prefix}${core}`;
}

/**
 * Returns lowercase candidate keys for duplicate-number detection within the same
 * document type (also matching legacy unprefixed rows for Executive/Office Orders).
 */
export function getDocumentNumberDuplicateKeys(
  documentType: string | null | undefined,
  rawNumber: string
): string[] {
  const canonical = formatDocumentNumber(documentType, rawNumber);
  if (!canonical) return [];

  const keys = new Set<string>([canonical.toLowerCase()]);
  const prefix = getDocumentNumberPrefix(documentType);
  if (prefix) {
    const bare = stripKnownOrderPrefix(canonical);
    if (bare) {
      keys.add(bare.toLowerCase());
      const shortCode = prefix.slice(0, 2).toLowerCase();
      keys.add(`${shortCode} ${bare.toLowerCase()}`);
    }
  }
  return Array.from(keys);
}
