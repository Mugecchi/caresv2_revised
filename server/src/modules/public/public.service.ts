import {
  COMMON_DOCUMENT_TYPES,
  type OrdinanceSort,
  type PaginationMeta,
  type PublicOrdinanceDetail,
  type PublicOrdinanceFacets,
  type PublicOrdinanceListItem,
  type PublicOrdinancesQuery,
  type VisitRecordResponse
} from "@repo/shared";
import {
  ACTIVE_ORDINANCE_WHERE,
  incrementOrdinanceDownloadCount,
  type DbClient,
  type Prisma
} from "../../core/database/index.js";
import { NotFoundError } from "../../core/errors/app-error.js";
import {
  extractYearFromDateString,
  parseLegacyDateToTimestamp
} from "../../core/utils/date-helpers.js";
import {
  resolveStoredFilePath,
  type ResolvedStoredFile
} from "../../core/utils/file-security.js";
import { buildPaginationMeta } from "../../core/utils/pagination.js";
import {
  mapPublicOrdinanceDetail,
  mapPublicOrdinanceListItem,
  resolveRelatedOrdinances
} from "../ordinances/ordinances.mapper.js";

const VISIT_DEDUP_WINDOW_MS = 30 * 60 * 1000;

export function buildOrdinanceOrderBy(
  sort: OrdinanceSort
): Prisma.ordinancesOrderByWithRelationInput[] {
  switch (sort) {
    case "oldest":
      return [{ id: "asc" }];
    case "most_downloaded":
      return [{ download_count: "desc" }, { id: "desc" }];
    case "number_asc":
      return [{ number: "asc" }, { id: "desc" }];
    case "number_desc":
      return [{ number: "desc" }, { id: "desc" }];
    case "newest":
    default:
      return [{ id: "desc" }];
  }
}

export function buildOrdinanceSearchWhere(filters: {
  search?: string;
  status?: string;
  documentType?: string;
  sponsor?: string;
  year?: string;
}): Prisma.ordinancesWhereInput {
  const andClauses: Prisma.ordinancesWhereInput[] = [];

  if (filters.search) {
    andClauses.push({
      OR: [
        { title: { contains: filters.search } },
        { number: { contains: filters.search } },
        { details: { contains: filters.search } },
        { sponsor: { contains: filters.search } },
        { related_ordinances: { contains: filters.search } }
      ]
    });
  }

  if (filters.status) {
    andClauses.push({ status: filters.status });
  }

  if (filters.documentType) {
    andClauses.push({ document_type: filters.documentType });
  }

  if (filters.sponsor) {
    andClauses.push({ sponsor: filters.sponsor });
  }

  if (filters.year) {
    andClauses.push({ date_issued: { contains: filters.year } });
  }

  return andClauses.length > 0 ? { AND: andClauses } : {};
}

export async function findOrdinancesPageSorted(
  db: DbClient,
  where: Prisma.ordinancesWhereInput,
  sort: OrdinanceSort,
  page: number,
  limit: number
) {
  const skip = (page - 1) * limit;

  if (sort === "newest" || sort === "oldest") {
    const candidates = await db.ordinances.findMany({
      where,
      select: {
        id: true,
        date_issued: true
      }
    });

    const direction = sort === "oldest" ? 1 : -1;
    const decorated = candidates.map((row) => ({
      id: row.id,
      timestamp: parseLegacyDateToTimestamp(row.date_issued)
    }));

    decorated.sort((a, b) => {
      if (a.timestamp !== null && b.timestamp !== null) {
        if (a.timestamp !== b.timestamp) {
          return (a.timestamp - b.timestamp) * direction;
        }
        return (a.id - b.id) * direction;
      }
      if (a.timestamp !== null) return -1;
      if (b.timestamp !== null) return 1;
      return (a.id - b.id) * direction;
    });

    const total = decorated.length;
    const pageIds = decorated.slice(skip, skip + limit).map((item) => item.id);
    if (pageIds.length === 0) {
      return { total, rows: [] };
    }

    const unorderedRows = await db.ordinances.findMany({
      where: { id: { in: pageIds } },
      include: {
        _count: {
          select: { documentation_reports: true }
        }
      }
    });

    const byId = new Map(unorderedRows.map((row) => [row.id, row]));
    const rows = pageIds
      .map((id) => byId.get(id))
      .filter((row): row is NonNullable<typeof row> => row !== undefined);

    return { total, rows };
  }

  const [total, rows] = await Promise.all([
    db.ordinances.count({ where }),
    db.ordinances.findMany({
      where,
      orderBy: buildOrdinanceOrderBy(sort),
      skip,
      take: limit,
      include: {
        _count: {
          select: { documentation_reports: true }
        }
      }
    })
  ]);

  return { total, rows };
}

export class PublicPortalService {
  constructor(
    private readonly db: DbClient,
    private readonly uploadsDir: string
  ) {}

  async listActiveOrdinances(
    query: PublicOrdinancesQuery
  ): Promise<{ items: PublicOrdinanceListItem[]; pagination: PaginationMeta }> {
    const where: Prisma.ordinancesWhereInput = {
      ...ACTIVE_ORDINANCE_WHERE,
      ...buildOrdinanceSearchWhere(query)
    };

    const { total, rows } = await findOrdinancesPageSorted(
      this.db,
      where,
      query.sort,
      query.page,
      query.limit
    );

    return {
      items: rows.map(mapPublicOrdinanceListItem),
      pagination: buildPaginationMeta(query.page, query.limit, total)
    };
  }

  async getActiveFacets(): Promise<PublicOrdinanceFacets> {
    const rows = await this.db.ordinances.findMany({
      where: ACTIVE_ORDINANCE_WHERE,
      select: {
        status: true,
        document_type: true,
        sponsor: true,
        date_issued: true
      }
    });

    const statuses = new Set<string>();
    const canonicalDocTypes = new Set<string>(COMMON_DOCUMENT_TYPES);
    const extraDocTypes = new Set<string>();
    const sponsors = new Set<string>();
    const years = new Set<string>();

    for (const row of rows) {
      if (row.status?.trim()) statuses.add(row.status.trim());
      const docType = row.document_type?.trim();
      if (docType && !canonicalDocTypes.has(docType)) {
        extraDocTypes.add(docType);
      }
      if (row.sponsor?.trim()) sponsors.add(row.sponsor.trim());
      const year = extractYearFromDateString(row.date_issued);
      if (year) years.add(year);
    }

    return {
      statuses: Array.from(statuses).sort((a, b) => a.localeCompare(b)),
      documentTypes: [
        ...COMMON_DOCUMENT_TYPES,
        ...Array.from(extraDocTypes).sort((a, b) => a.localeCompare(b))
      ],
      sponsors: Array.from(sponsors).sort((a, b) => a.localeCompare(b)),
      years: Array.from(years).sort((a, b) => b.localeCompare(a))
    };
  }

  async getActiveOrdinanceDetail(id: number): Promise<PublicOrdinanceDetail> {
    const record = await this.db.ordinances.findFirst({
      where: { id, ...ACTIVE_ORDINANCE_WHERE },
      include: {
        documentation_reports: {
          orderBy: { id: "asc" }
        }
      }
    });

    if (!record) {
      throw new NotFoundError("Record not found.");
    }

    const related = await resolveRelatedOrdinances(
      this.db,
      record.related_ordinances,
      record.id,
      true
    );

    return mapPublicOrdinanceDetail(record, related);
  }

  async prepareOrdinanceDownload(
    id: number,
    inline: boolean
  ): Promise<{ file: ResolvedStoredFile; downloadFileName: string }> {
    const record = await this.db.ordinances.findFirst({
      where: { id, ...ACTIVE_ORDINANCE_WHERE },
      select: { id: true, number: true, file_path: true }
    });

    if (!record) {
      throw new NotFoundError("Record not found.");
    }

    const file = await resolveStoredFilePath(this.uploadsDir, record.file_path);

    if (!inline) {
      await incrementOrdinanceDownloadCount(this.db, record.id);
    }

    const labelPrefix = record.number
      ? record.number.replace(/[^a-zA-Z0-9._-]+/g, "_")
      : `ordinance_${record.id}`;
    const downloadFileName = `${labelPrefix}${file.extension || ""}`;

    return { file, downloadFileName };
  }

  async prepareReportDownload(
    reportId: number
  ): Promise<{ file: ResolvedStoredFile; downloadFileName: string }> {
    const report = await this.db.documentation_reports.findUnique({
      where: { id: reportId },
      include: {
        ordinances: {
          select: { id: true, is_deleted: true }
        }
      }
    });

    if (!report || !report.ordinances || report.ordinances.is_deleted) {
      throw new NotFoundError("Documentation report not found.");
    }

    const file = await resolveStoredFilePath(this.uploadsDir, report.filepath);
    const labelBase = report.related_documents
      ? report.related_documents.slice(0, 60).replace(/[^a-zA-Z0-9._-]+/g, "_")
      : `report_${report.id}`;
    const downloadFileName = `${labelBase}${file.extension || ""}`;

    return { file, downloadFileName };
  }

  async recordVisit(
    rawIp: string | undefined,
    rawUserAgent: string | undefined
  ): Promise<VisitRecordResponse> {
    const ipAddress = (rawIp ?? "unknown").slice(0, 45);
    const userAgent = (rawUserAgent ?? "unknown").slice(0, 1000);
    const cutoff = new Date(Date.now() - VISIT_DEDUP_WINDOW_MS);

    const recent = await this.db.viewers.findFirst({
      where: {
        ip_address: ipAddress,
        user_agent: userAgent,
        timestamp: { gte: cutoff }
      },
      select: { id: true }
    });

    if (recent) {
      return { recorded: false };
    }

    await this.db.viewers.create({
      data: {
        ip_address: ipAddress,
        user_agent: userAgent,
        timestamp: new Date()
      }
    });

    return { recorded: true };
  }
}
