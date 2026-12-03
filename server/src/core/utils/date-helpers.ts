const FOUR_DIGIT_YEAR_RE = /\b(19\d{2}|20\d{2}|21\d{2})\b/;

const MONTH_INDEX_MAP: Readonly<Record<string, number>> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11
};

const MONTH_NAME_GROUP =
  "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

const ISO_DATE_RE = /^((?:19|20|21)\d{2})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/;
const YEAR_MONTH_RE = /^((?:19|20|21)\d{2})[-/](\d{1,2})$/;
const MONTH_DAY_YEAR_RE = new RegExp(
  `\\b${MONTH_NAME_GROUP}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:\\s*,?\\s*|\\s+)((?:19|20|21)\\d{2})\\b`,
  "i"
);
const DAY_MONTH_YEAR_RE = new RegExp(
  `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:day\\s+of\\s+|of\\s+)?${MONTH_NAME_GROUP}\\.?\\s*,?\\s*((?:19|20|21)\\d{2})\\b`,
  "i"
);
const NUMERIC_DMY_MDY_RE = /^(\d{1,2})[-/](\d{1,2})[-/]((?:19|20|21)\d{2})$/;
const MONTH_YEAR_RE = new RegExp(
  `\\b${MONTH_NAME_GROUP}\\.?\\s*,?\\s*((?:19|20|21)\\d{2})\\b`,
  "i"
);

function buildValidUtcTimestamp(year: number, monthIndex: number, day: number): number | null {
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) {
    return null;
  }
  const ts = Date.UTC(year, monthIndex, day);
  return Number.isFinite(ts) ? ts : null;
}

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
 * Parses legacy free-form `VARCHAR(255)` `date_issued` strings into a UTC timestamp
 * for chronological sorting across ISO, Month-Day-Year, Day-Month-Year, numeric, and year-only values.
 * Returns `null` for empty or unparseable values so undated records always sort last.
 */
export function parseLegacyDateToTimestamp(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const isoMatch = ISO_DATE_RE.exec(trimmed);
  if (isoMatch?.[1] && isoMatch[2] && isoMatch[3]) {
    return buildValidUtcTimestamp(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3])
    );
  }

  const mdyText = MONTH_DAY_YEAR_RE.exec(trimmed);
  if (mdyText?.[1] && mdyText[2] && mdyText[3]) {
    const monthIndex = MONTH_INDEX_MAP[mdyText[1].toLowerCase()];
    if (monthIndex !== undefined) {
      return buildValidUtcTimestamp(Number(mdyText[3]), monthIndex, Number(mdyText[2]));
    }
  }

  const dmyText = DAY_MONTH_YEAR_RE.exec(trimmed);
  if (dmyText?.[1] && dmyText[2] && dmyText[3]) {
    const monthIndex = MONTH_INDEX_MAP[dmyText[2].toLowerCase()];
    if (monthIndex !== undefined) {
      return buildValidUtcTimestamp(Number(dmyText[3]), monthIndex, Number(dmyText[1]));
    }
  }

  const numericMatch = NUMERIC_DMY_MDY_RE.exec(trimmed);
  if (numericMatch?.[1] && numericMatch[2] && numericMatch[3]) {
    const first = Number(numericMatch[1]);
    const second = Number(numericMatch[2]);
    const year = Number(numericMatch[3]);
    if (first > 12 && second <= 12) {
      return buildValidUtcTimestamp(year, second - 1, first);
    }
    return buildValidUtcTimestamp(year, first - 1, second);
  }

  const ymMatch = YEAR_MONTH_RE.exec(trimmed);
  if (ymMatch?.[1] && ymMatch[2]) {
    return buildValidUtcTimestamp(Number(ymMatch[1]), Number(ymMatch[2]) - 1, 1);
  }

  const monthYearMatch = MONTH_YEAR_RE.exec(trimmed);
  if (monthYearMatch?.[1] && monthYearMatch[2]) {
    const monthIndex = MONTH_INDEX_MAP[monthYearMatch[1].toLowerCase()];
    if (monthIndex !== undefined) {
      return buildValidUtcTimestamp(Number(monthYearMatch[2]), monthIndex, 1);
    }
  }

  const yearOnly = extractYearFromDateString(trimmed);
  if (yearOnly) {
    return buildValidUtcTimestamp(Number(yearOnly), 0, 1);
  }

  return null;
}

/**
 * Builds a UTC YYYY-MM-DD day key for analytics bucketing.
 */
export function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}
