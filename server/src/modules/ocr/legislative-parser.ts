import {
  formatDocumentNumber,
  isMemoDocumentType,
  type OcrExtractedFields
} from "@repo/shared";

const MONTH_MAP: Readonly<Record<string, string>> = {
  jan: "01",
  january: "01",
  feb: "02",
  february: "02",
  mar: "03",
  march: "03",
  apr: "04",
  april: "04",
  may: "05",
  jun: "06",
  june: "06",
  jul: "07",
  july: "07",
  aug: "08",
  august: "08",
  sep: "09",
  sept: "09",
  september: "09",
  oct: "10",
  october: "10",
  nov: "11",
  november: "11",
  dec: "12",
  december: "12"
};

const MONTH_PATTERN =
  "(?:January|February|March|April|May|June|July|August|September|Sept|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\\.?";

const ROMAN_NUMERALS = new Set(["II", "III", "IV", "V", "VI"]);

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function cleanOcrLineArtifacts(text: string): string {
  return text
    .replace(/\s+[(\\|/]\s*$/gm, "")
    .replace(/^[|\\/\s]+(?=[A-Z0-9"“])/gm, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function toIsoDate(yearStr: string, monthRaw: string, dayStr: string): string | null {
  const monthKey = monthRaw.replace(/\.$/, "").toLowerCase();
  const month = MONTH_MAP[monthKey];
  const day = Number.parseInt(dayStr, 10);
  const year = Number.parseInt(yearStr, 10);
  if (!month || !Number.isInteger(day) || day < 1 || day > 31 || year < 1950 || year > 2100) {
    return null;
  }
  return `${year}-${month}-${String(day).padStart(2, "0")}`;
}

function parseFlexibleDate(raw: string): string | null {
  const cleaned = raw.replace(/\s+/g, " ").trim();

  // Month DD, YYYY (e.g. June 18, 2026 / May 8, 2014 / October 14, 2026)
  const mdy = new RegExp(`\\b(${MONTH_PATTERN})\\s+(\\d{1,2}),?\\s+(19\\d{2}|20\\d{2})\\b`, "i").exec(
    cleaned
  );
  if (mdy?.[1] && mdy[2] && mdy[3]) {
    return toIsoDate(mdy[3], mdy[1], mdy[2]);
  }

  // DD Month YYYY (e.g. 07 OCTOBER 2026 / 15 October 2026)
  const dmy = new RegExp(
    `\\b(\\d{1,2})(?:st|nd|rd|th|["'”])?\\s+(?:day\\s+of\\s+)?(${MONTH_PATTERN}),?\\s+(19\\d{2}|20\\d{2})\\b`,
    "i"
  ).exec(cleaned);
  if (dmy?.[1] && dmy[2] && dmy[3]) {
    return toIsoDate(dmy[3], dmy[2], dmy[1]);
  }

  // YYYY-MM-DD
  const iso = /\b(19\d{2}|20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/.exec(cleaned);
  if (iso?.[1] && iso[2] && iso[3]) {
    const m = Number.parseInt(iso[2], 10);
    const d = Number.parseInt(iso[3], 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${iso[1]}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }

  return null;
}

function toTitleCaseName(raw: string): string {
  const trimmed = normalizeWhitespace(raw.replace(/^the\s+/i, ""));
  if (!trimmed) return "";

  const isMostlyUpper =
    trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed);
  if (!isMostlyUpper) {
    return trimmed;
  }

  return trimmed
    .split(" ")
    .map((word) => {
      const bare = word.replace(/[.,]/g, "");
      if (ROMAN_NUMERALS.has(bare)) return word;
      if (/^[A-Z]\.$/.test(word)) return word;
      if (word.includes("-")) {
        return word
          .split("-")
          .map((part) =>
            part.length > 0
              ? part[0]!.toUpperCase() + part.slice(1).toLowerCase()
              : part
          )
          .join("-");
      }
      return word.length > 0
        ? word[0]!.toUpperCase() + word.slice(1).toLowerCase()
        : word;
    })
    .join(" ");
}

function detectDocumentType(firstPage: string, fileName?: string): string | null {
  const headerSlice = firstPage.slice(0, 1500);

  if (/\bOFFICE\s+ORDER\b/i.test(headerSlice)) return "Office Order";
  if (/\bEXECUTIVE\s+ORDER\b/i.test(headerSlice)) return "Executive Order";
  if (/\bCONTRACT\s+OF\s+SERVICE\b/i.test(headerSlice)) return "Contract of Service";
  if (/\b(?:1ST|2ND|3RD|\d+TH)?\s*INDORSEMENT\b|\bENDORSEMENT\b/i.test(headerSlice.slice(0, 600))) {
    return "Endorsement";
  }
  if (/^\s*MEMORANDUM\b/im.test(headerSlice) || /\bMEMORANDUM\s+NO\./i.test(headerSlice)) {
    return "Memo";
  }
  if (/\bRESOLUTION\s+NO\./i.test(headerSlice)) return "Resolution";
  if (/\bORDINANCE\s+NO\./i.test(headerSlice)) return "Ordinance";

  // Fallback to filename clues if OCR missed header
  if (fileName) {
    const fn = fileName.toLowerCase();
    if (/(?:^|[\s_-])oo[\s_-]/.test(fn) || fn.includes("office order")) return "Office Order";
    if (/(?:^|[\s_-])eo[\s_-]/.test(fn) || fn.includes("executive order")) return "Executive Order";
    if (fn.includes("memo")) return "Memo";
    if (/(?:^|[\s_-])res\.?[\s_-]/.test(fn) || fn.includes("resolution")) return "Resolution";
    if (fn.includes("endorse") || fn.includes("indorse")) return "Endorsement";
    if (fn.includes("contract")) return "Contract of Service";
    if (fn.includes("ord")) return "Ordinance";
  }

  return null;
}

function extractDocumentNumber(
  firstPage: string,
  docType: string | null,
  fileName?: string
): string | null {
  // 1. "ORDINANCE NO. 2014 - 023", "RESOLUTION NO. 2026 —- 230", "ORDINANCE NO. 2011-016"
  const explicitYearFirst =
    /\b(?:ORDINANCE|RESOLUTION|EXECUTIVE\s+ORDER|OFFICE\s+ORDER|MEMORANDUM|MEMO)\s+NO\.?\s*((?:19|20)\d{2})\s*[-–—]+\s*(\d{1,4}[A-Z]?)\b/i.exec(
      firstPage
    );
  if (explicitYearFirst?.[1] && explicitYearFirst[2]) {
    return `${explicitYearFirst[1]}-${explicitYearFirst[2]}`;
  }

  // 2. "Office Order No. 171\nSeries of 2026" or "Executive Order No. 12, Series of 2026"
  const noWithSeries =
    /\b(?:OFFICE\s+ORDER|EXECUTIVE\s+ORDER|MEMORANDUM|MEMO|ORDINANCE|RESOLUTION)\s+NO\.?\s*(\d{1,4}[A-Z]?)\s*(?:,|\s|\n){1,12}Series\s+of\s+((?:19|20)\d{2})\b/i.exec(
      firstPage
    );
  if (noWithSeries?.[1] && noWithSeries[2]) {
    const seq = /^\d+$/.test(noWithSeries[1])
      ? noWithSeries[1].padStart(3, "0")
      : noWithSeries[1];
    return `${noWithSeries[2]}-${seq}`;
  }

  // 3. Standalone "Office Order No. 171" / "Memo No. 2026-04"
  const standaloneNo =
    /\b(?:OFFICE\s+ORDER|EXECUTIVE\s+ORDER|MEMORANDUM|MEMO|ORDINANCE|RESOLUTION)\s+NO\.?\s*([0-9]{1,4}(?:\s*[-–—]+\s*[0-9A-Z]{1,4})?)\b/i.exec(
      firstPage.slice(0, 1200)
    );
  if (standaloneNo?.[1]) {
    const cleaned = standaloneNo[1].replace(/\s*[-–—]+\s*/g, "-").trim();
    if (cleaned.length >= 2) {
      return cleaned;
    }
  }

  // 4. Filename fallback (only if filename actually contains a YYYY-NNN pattern, e.g. "2014-023.pdf")
  if (fileName && docType !== "Memo") {
    const fnMatch = /\b((?:19|20)\d{2})[-_\s]+(\d{2,4})\b/.exec(fileName);
    if (fnMatch?.[1] && fnMatch[2]) {
      return `${fnMatch[1]}-${fnMatch[2]}`;
    }
  }

  return null;
}

function extractTitle(firstPage: string, docType: string | null): string | null {
  // Pattern A: Memo / Office Order / Executive Order / Endorsement -> "SUBJECT : ..."
  const subjectMatch =
    /\bSUBJECT\s*[:;]\s*([\s\S]{5,600}?)(?=\n\s*(?:DATE\s*[:;]|WHEREAS|As\s+the\b|In\s+line\s+with\b|In\s+this\s+regard\b|For\s+your\b|Pursuant\s+to\b|Effective\b|The\s+above\b|Please\b|SECTION\s+1\b|\n))/i.exec(
      firstPage
    );
  if (subjectMatch?.[1]) {
    const lines = subjectMatch[1]
      .split("\n")
      .map((l) => cleanOcrLineArtifacts(l))
      .filter((l) => l.length > 0);

    // Stop if a line looks like the start of a regular prose paragraph (sentence-case body after uppercase subject)
    const collected: string[] = [];
    for (const line of lines) {
      if (collected.length > 0 && /^(?:DATE|TO|FROM)\s*[:;]/i.test(line)) {
        break;
      }
      collected.push(line);
    }

    const joined = normalizeWhitespace(collected.join(" "))
      .replace(/\s+-\s+/g, "-")
      .replace(/([A-Za-z])-\s+([A-Za-z])/g, "$1-$2");
    if (joined.length >= 5) {
      return joined.slice(0, 1000);
    }
  }

  // Pattern B: Ordinance / Resolution -> Title block between "ORDINANCE/RESOLUTION NO. ..." and "(Sponsor: ...)" or "WHEREAS"
  if (docType === "Ordinance" || docType === "Resolution" || /\b(?:ORDINANCE|RESOLUTION)\s+NO\./i.test(firstPage)) {
    const headerMatch =
      /\b(?:ORDINANCE|RESOLUTION)\s+NO\.?\s*[^\n]+\n([\s\S]{10,1200}?)(?=\n\s*(?:\(\s*Sponsor|\(\s*Author|Sponsored\s+by|WHEREAS\b|NOW\s+THEREFORE|BE\s+IT\s+RESOLVED|SECTION\s+1\b))/i.exec(
        firstPage
      );
    if (headerMatch?.[1]) {
      const cleaned = normalizeWhitespace(
        headerMatch[1]
          .split("\n")
          .map((l) => cleanOcrLineArtifacts(l))
          .filter((l) => l.length > 0)
          .join(" ")
      );
      if (cleaned.length >= 10) {
        return cleaned.slice(0, 1000);
      }
    }
  }

  // Pattern C: "AN ORDINANCE ..." or "A RESOLUTION ..." anywhere in top half
  const fallbackMatch =
    /\b((?:AN\s+ORDINANCE|A?\s*RESOLUTION\s+(?:DECLARING|APPROVING|AUTHORIZING|ADOPTING|REQUESTING|COMMENDING|STRONGLY|EXPRESSING))[A-Z0-9\s,."“”'()\-:;₱P]{15,900}?)(?=\n\s*(?:\(\s*Sponsor|WHEREAS\b|SECTION\s+1\b))/i.exec(
      firstPage
    );
  if (fallbackMatch?.[1]) {
    return normalizeWhitespace(cleanOcrLineArtifacts(fallbackMatch[1])).slice(0, 1000);
  }

  return null;
}

function matchKnownSponsor(
  candidate: string,
  knownSponsors: readonly string[]
): string {
  const normCandidate = candidate.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim();
  if (!normCandidate) return candidate;

  for (const known of knownSponsors) {
    const normKnown = known.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim();
    if (normKnown === normCandidate) return known;
  }

  // Substring / surname + first-name match (e.g., "Hon. Paul Vincent R. Mauricio" matches "Paul Vincent Mauricio")
  const tokens = normCandidate
    .split(/\s+/)
    .filter((t) => t.length > 2 && t !== "hon" && t !== "the");

  if (tokens.length >= 2) {
    for (const known of knownSponsors) {
      const normKnown = known.toLowerCase().replace(/[^a-z0-9\s]/g, "");
      const matchedTokens = tokens.filter((t) => normKnown.includes(t));
      if (matchedTokens.length >= Math.min(2, tokens.length)) {
        return known;
      }
    }
  }

  return candidate;
}

function extractSponsor(
  firstPage: string,
  knownSponsors: readonly string[]
): string | null {
  // 1. Sangguniang Panlungsod: "(Sponsor: HON. PAUL VINCENT R. MAURICIO)"
  const parenSponsor = /\(\s*(?:Sponsor|Author|Proponent)s?\s*[:;]\s*([^)\n]{3,160})\)/i.exec(
    firstPage
  );
  if (parenSponsor?.[1]) {
    const normalized = toTitleCaseName(parenSponsor[1]);
    return matchKnownSponsor(normalized, knownSponsors).slice(0, 255);
  }

  // 2. Office of the City Mayor memos/orders: "FROM : CITY MAYOR" / "FROM: THE CITY MAYOR"
  const fromLine = /^\s*FROM\s*[:;]\s*([^\n]{3,160})/im.exec(firstPage.slice(0, 1200));
  if (fromLine?.[1]) {
    const normalized = toTitleCaseName(fromLine[1]);
    return matchKnownSponsor(normalized, knownSponsors).slice(0, 255);
  }

  // 3. Fallback: "ON MOTION of Honorable Jose L. Abad"
  const motionMatch = /\bON\s+MOTION\s+of\s+((?:Hon\.?|Honorable)\s+[A-Z][a-zA-Z.\s-]{3,80}?)(?:,|;|\n)/i.exec(
    firstPage
  );
  if (motionMatch?.[1]) {
    const normalized = toTitleCaseName(motionMatch[1].replace(/^Honorable\b/i, "Hon."));
    return matchKnownSponsor(normalized, knownSponsors).slice(0, 255);
  }

  return null;
}

function extractDateIssued(fullText: string, firstPage: string): string | null {
  const candidates: Array<string | undefined> = [
    // Explicit DATE: line on Memos
    /^\s*DATE\s*[:;]\s*([^\n]{6,60})/im.exec(firstPage)?.[1],
    // ENACTED / ADOPTED and APPROVED
    /\bENACTED\s*[:;]\s*([^\n]{6,50})/i.exec(fullText)?.[1],
    /\bADOPTED(?:\s+and\s+APPROVED)?\s*[:;]\s*([^\n]{6,50})/i.exec(fullText)?.[1],
    // "Regular Session held on June 18, 2026"
    /\bheld\s+on\s+([A-Za-z]+\.?\s+\d{1,2},?\s+(?:19|20)\d{2})/i.exec(firstPage)?.[1],
    // "Issued this 7th day of October 2026"
    /\bIssued\s+this\s+([^\n,]{6,50}(?:19|20)\d{2})/i.exec(firstPage)?.[1],
    // Standalone date before ", Cauayan City, Isabela" (Office Order)
    new RegExp(
      `(${MONTH_PATTERN}\\s+\\d{1,2},?\\s+(?:19|20)\\d{2})\\s*,\\s*Cauayan\\s+City`,
      "i"
    ).exec(firstPage)?.[1]
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const iso = parseFlexibleDate(candidate);
    if (iso) return iso;
  }

  // Fallback: first date appearing on page 1
  return parseFlexibleDate(firstPage);
}

function extractDateEffectivity(
  fullText: string,
  dateIssued: string | null
): string | null {
  // 1. Mayor approval date on final page: "APPROVED: ... August 3, 2026\n(Date)"
  const approvalSection = /\bAPPROVED\s*:([\s\S]{0,300})$/i.exec(fullText);
  if (approvalSection?.[1]) {
    const approvedDate = parseFlexibleDate(approvalSection[1]);
    if (approvedDate) {
      return approvedDate;
    }
  }

  // 2. Effectivity section clause: "Effectivity. This ordinance shall take effect fifteen (15) days upon approval."
  const effectivityClause =
    /\b(?:Effectivity|take\s+effect)[\s.:-]*([^.\n]{5,180})/i.exec(fullText);
  if (effectivityClause?.[1]) {
    const clause = normalizeWhitespace(effectivityClause[1]);
    const explicitDate = parseFlexibleDate(clause);
    if (explicitDate) return explicitDate;

    const daysMatch = /(\d{1,3})\s*\)\s*days|\b(\d{1,3})\s+days/i.exec(clause);
    const days = daysMatch?.[1] ?? daysMatch?.[2];
    if (days) {
      return `${days} days upon approval`;
    }
    if (/upon\s+(?:its\s+)?approval|immediately/i.test(clause)) {
      return dateIssued ?? "Upon approval";
    }
  }

  return null;
}

function extractStatus(fullText: string, docType: string | null): string {
  if (/\bREPEALED\b/i.test(fullText.slice(0, 600))) return "Repealed";
  if (/\bAMENDING\b|\bAMENDED\b/i.test(fullText.slice(0, 800)) && docType === "Ordinance") {
    return "Enacted";
  }
  if (/\bENACTED\s*:/i.test(fullText) || docType === "Ordinance") return "Enacted";
  if (/\bAPPROVED\b|\bADOPTED\b/i.test(fullText)) return "Approved";
  return "Approved";
}

function extractRelatedOrdinances(
  fullText: string,
  ownNumber: string | null
): string | null {
  const found = new Set<string>();
  const ownNorm = ownNumber ? ownNumber.replace(/\s+/g, "").toLowerCase() : "";

  const patterns: RegExp[] = [
    /\b((?:Barangay\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\s+)?Ordinance\s+No\.?\s*\d{1,4}(?:\s*[-–—]\s*\d{1,4})?(?:,?\s*[Ss]eries\s+of\s+(?:19|20)\d{2})?)/g,
    /\b(Resolution\s+No\.?\s*\d{1,4}(?:\s*[-–—]\s*\d{1,4})?(?:,?\s*[Ss]eries\s+of\s+(?:19|20)\d{2})?)/g,
    /\b(Executive\s+Order\s+No\.?\s*\d{1,4}(?:\s*[-–—]\s*\d{1,4})?(?:,?\s*[Ss]eries\s+of\s+(?:19|20)\d{2})?)/g,
    /\b(Memorandum\s+Circular\s+No\.?\s*\d{2,4}[-–—]\d{1,4})/g,
    /\b((?:Republic\s+Act(?:\s+No\.?)?|R\.?A\.?(?:\s+No\.?)?)\s*\d{3,6})\b/gi
  ];

  for (const regex of patterns) {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(fullText)) !== null) {
      const ref = normalizeWhitespace(match[1] ?? "");
      if (!ref) continue;
      const refNorm = ref.replace(/\s+/g, "").toLowerCase();
      if (ownNorm && refNorm.includes(ownNorm)) continue;
      // Canonicalize "RA 9262" / "R.A. No. 9262" / "Republic Act 9262"
      const raMatch = /^(?:republic\s+act(?:\s+no\.?)?|r\.?a\.?(?:\s+no\.?)?)\s*(\d{3,6})$/i.exec(
        ref
      );
      if (raMatch?.[1]) {
        found.add(`RA ${raMatch[1]}`);
      } else {
        found.add(ref);
      }
      if (found.size >= 8) break;
    }
  }

  return found.size > 0 ? Array.from(found).join(", ").slice(0, 5000) : null;
}

function extractDetails(firstPage: string): string | null {
  const lines = firstPage
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  // Start capturing at the first body marker (WHEREAS, SECTION 1, or prose after SUBJECT/DATE)
  let startIdx = lines.findIndex((line) =>
    /^(?:WHEREAS|SECTION\s+1\b|In\s+line\s+with|As\s+the\s+designated|Pursuant\s+to|Notice\s+is\s+hereby)/i.test(
      line
    )
  );

  if (startIdx === -1) {
    const subjIdx = lines.findIndex((line) => /^(?:DATE|SUBJECT)\s*[:;]/i.test(line));
    if (subjIdx >= 0 && subjIdx + 1 < lines.length) {
      startIdx = subjIdx + 1;
    } else {
      startIdx = 0;
    }
  }

  const bodyLines: string[] = [];
  for (let i = startIdx; i < lines.length; i += 1) {
    const line = lines[i]!;
    // Stop at Cauayan City Hall letterhead footer / signature boilerplate
    if (
      /Cauayan\s+City\s+Hall|cityofcauayan\.gov\.ph|citymayorsoffice|Form\s+No\.\s*SPO|UNA\s+KA\s+DITO/i.test(
        line
      )
    ) {
      break;
    }
    bodyLines.push(cleanOcrLineArtifacts(line));
  }

  const text = bodyLines.filter((l) => l.length > 1).join("\n").trim();
  return text.length >= 20 ? text.slice(0, 15_000) : null;
}

export function parseLegislativeDocument(
  rawText: string,
  options: { fileName?: string; knownSponsors?: readonly string[] } = {}
): OcrExtractedFields {
  const pages = rawText.split(/\n*--- PAGE BREAK ---\n*/);
  const firstPage = pages[0] ?? rawText;
  const knownSponsors = options.knownSponsors ?? [];

  const documentType = detectDocumentType(firstPage, options.fileName);
  const rawNumber = extractDocumentNumber(firstPage, documentType, options.fileName);
  const title = extractTitle(firstPage, documentType);
  const sponsor = extractSponsor(firstPage, knownSponsors);
  const dateIssued = extractDateIssued(rawText, firstPage);
  const dateEffectivity = extractDateEffectivity(rawText, dateIssued);
  const status = extractStatus(rawText, documentType);

  let number: string | null = rawNumber
    ? formatDocumentNumber(documentType, rawNumber) || null
    : null;
  if (!number && isMemoDocumentType(documentType) && dateIssued) {
    const yearMatch = /\b((?:19|20)\d{2})\b/.exec(dateIssued);
    if (yearMatch?.[1]) {
      number = yearMatch[1];
    }
  }

  const relatedOrdinances = extractRelatedOrdinances(rawText, rawNumber ?? number);
  const details = extractDetails(firstPage);

  return {
    title,
    number,
    documentType,
    status,
    dateIssued,
    dateEffectivity,
    sponsor,
    relatedOrdinances,
    details
  };
}
