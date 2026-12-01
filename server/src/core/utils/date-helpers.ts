const FOUR_DIGIT_YEAR_RE = /\b(19\d{2}|20\d{2}|21\d{2})\b/;

/**
 * Extracts a 4-digit calendar year from legacy free-form `VARCHAR(255)` date strings (`PCR-09`),
 * e.g. "2024-03-15", "March 15, 2024", "15/03/2024", or "2024".
 */
export function extractYearFromDateString(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const match = FOUR_DIGIT_YEAR_RE.exec(raw);
  return match?.[1] ?? null;
}

/**
 * Builds a UTC YYYY-MM-DD day key for analytics bucketing.
 */
export function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}
