import { describe, expect, it } from "vitest";
import { parseLegislativeDocument } from "../../src/modules/ocr/legislative-parser.js";

describe("Cauayan City Legislative OCR Parser", () => {
  it("extracts Office Order fields (Series + No, SUBJECT, FROM, Date)", () => {
    const sample = `
Republic of the Philippines
Province of Isabela
CITY OF CAUAYAN
OFFICE OF THE CITY MAYOR
Office Order No. 171
Series of 2026
TO : MS. EDNA A. ASUNCION
FROM : CITY MAYOR
SUBJECT : DESIGNATION AS SPECIAL DRAWING and
DISBURSING OFFICER For the Provision of Bahay Pag-
Asa Residents Daily Food Subsistence for the Month of
October 2026
As the designated Focal Person of the Provision of Bahay Pag-Asa Residents...
For your compliance.
October 14, 2026, Cauayan City, Isabela.
`;

    const parsed = parseLegislativeDocument(sample, {
      fileName: "OO 2026-171.pdf",
      knownSponsors: ["Office of the City Mayor"]
    });

    expect(parsed.documentType).toBe("Office Order");
    expect(parsed.number).toBe("OO no. 2026-171");
    expect(parsed.title).toContain("Bahay Pag-Asa");
    expect(parsed.dateIssued).toBe("2026-10-14");
    expect(parsed.sponsor).toBe("Office of the City Mayor");
  });

  it("extracts Executive Order fields formatted as EO no. YYYY-NNN", () => {
    const sample = `
Republic of the Philippines
Province of Isabela
CITY OF CAUAYAN
OFFICE OF THE CITY MAYOR
Executive Order No. 1
Series of 2026
SUBJECT: REORGANIZATION OF THE CITY DISASTER RISK REDUCTION COUNCIL
DATE: January 12, 2026
`;

    const parsed = parseLegislativeDocument(sample, {
      fileName: "EO 2026-001.pdf"
    });

    expect(parsed.documentType).toBe("Executive Order");
    expect(parsed.number).toBe("EO no. 2026-001");
    expect(parsed.dateIssued).toBe("2026-01-12");
  });

  it("extracts Resolution fields with em-dash number, ALL-CAPS Sponsor normalization, and references", () => {
    const sample = `
Office of the Sangguniang Panlungsod
Resolution approved by the Sangguniang Panlungsod of the City of Cauayan, Isabela,
during its Regular Session held on June 18, 2026 at the Sangguniang Panlungsod Session Hall.
RESOLUTION NO. 2026 —- 230
RESOLUTION DECLARING BARANGAY SAN ANTONIO ORDINANCE NO. 02, SERIES OF 2026 CONSISTENT WITH RA 7160.
(Sponsor: HON. PAUL VINCENT R. MAURICIO)
WHEREAS, Section 391 of RA 7160 limits barangay ordinance penalties.
`;

    const parsed = parseLegislativeDocument(sample, {
      fileName: "res. 2026-230.pdf"
    });

    expect(parsed.documentType).toBe("Resolution");
    expect(parsed.number).toBe("2026-230");
    expect(parsed.sponsor).toBe("Hon. Paul Vincent R. Mauricio");
    expect(parsed.dateIssued).toBe("2026-06-18");
    expect(parsed.relatedOrdinances).toContain("RA 7160");
  });

  it("extracts Memo fields (MEMORANDUM, SUBJECT, DATE, FROM)", () => {
    const sample = `
OFFICE OF THE CITY MAYOR
MEMORANDUM
TO: ALL DEPARTMENT HEADS
FROM: THE CITY MAYOR
SUBJECT: ATTENDANCE TO THE DAGYAW TOWN HALL MEETING
DATE: 07 OCTOBER 2026
In line with the City Government of Cauayan's commitment to open governance...
Issued this 7" day of October 2026, in the City of Cauayan, Isabela.
`;

    const parsed = parseLegislativeDocument(sample, { fileName: "MEMO DAGYAW.pdf" });

    expect(parsed.documentType).toBe("Memo");
    expect(parsed.number).toBe("2026");
    expect(parsed.title).toBe("ATTENDANCE TO THE DAGYAW TOWN HALL MEETING");
    expect(parsed.dateIssued).toBe("2026-10-07");
    expect(parsed.sponsor).toBe("City Mayor");
  });

  it("extracts Ordinance fields including Effectivity clause and RA references", () => {
    const sample = `
Ordinance approved by the Sangguniang Panlungsod in its Regular Session held on May 8, 2014.
ORDINANCE NO. 2014 - 023
AN ORDINANCE ESTABLISHING THE VAWC DESK IN THE CITY OF CAUAYAN IN RELATION TO REPUBLIC ACT 9262.
(Sponsor: Hon. Edwin G. Lucas)
WHEREAS, in compliance with Memorandum Circular No. 2010-2 and RA 9262...
--- PAGE BREAK ---
SECTION 8. Effectivity. This ordinance shall take effect fifteen (15) days upon approval.
ENACTED: May 8, 2014.
`;

    const parsed = parseLegislativeDocument(sample, {
      fileName: "2014-023.pdf",
      knownSponsors: ["Hon. Edwin G. Lucas"]
    });

    expect(parsed.documentType).toBe("Ordinance");
    expect(parsed.number).toBe("2014-023");
    expect(parsed.status).toBe("Enacted");
    expect(parsed.sponsor).toBe("Hon. Edwin G. Lucas");
    expect(parsed.dateIssued).toBe("2014-05-08");
    expect(parsed.dateEffectivity).toBe("15 days upon approval");
    expect(parsed.relatedOrdinances).toContain("RA 9262");
  });
});
