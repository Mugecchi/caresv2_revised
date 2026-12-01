import type {
  DocumentationReportDto,
  OrdinanceDetail,
  OrdinanceSummary,
  PublicOrdinanceDetail,
  PublicOrdinanceListItem,
  RelatedOrdinanceLink
} from "@repo/shared";
import type {
  DbClient,
  documentation_reports,
  ordinances
} from "../../core/database/index.js";
import { extractFileMeta } from "../../core/utils/file-security.js";

export function mapDocumentationReport(
  record: documentation_reports
): DocumentationReportDto {
  const meta = extractFileMeta(record.filepath);
  return {
    id: record.id,
    ordinanceId: record.ordinance_id,
    relatedDocuments: record.related_documents,
    hasFile: meta.hasFile,
    fileName: meta.fileName,
    fileExtension: meta.fileExtension
  };
}

export function mapOrdinanceSummary(
  record: ordinances & { _count: { documentation_reports: number } }
): OrdinanceSummary {
  const meta = extractFileMeta(record.file_path);
  return {
    id: record.id,
    number: record.number,
    title: record.title,
    documentType: record.document_type,
    status: record.status,
    sponsor: record.sponsor,
    dateIssued: record.date_issued,
    dateEffectivity: record.date_effectivity,
    downloadCount: record.download_count ?? 0,
    isDeleted: record.is_deleted,
    hasFile: meta.hasFile,
    fileName: meta.fileName,
    reportsCount: record._count.documentation_reports
  };
}

export function mapPublicOrdinanceListItem(
  record: ordinances & { _count: { documentation_reports: number } }
): PublicOrdinanceListItem {
  const meta = extractFileMeta(record.file_path);
  return {
    id: record.id,
    number: record.number,
    title: record.title,
    documentType: record.document_type,
    status: record.status,
    sponsor: record.sponsor,
    dateIssued: record.date_issued,
    dateEffectivity: record.date_effectivity,
    downloadCount: record.download_count ?? 0,
    hasFile: meta.hasFile,
    fileName: meta.fileName,
    reportsCount: record._count.documentation_reports
  };
}

export function mapOrdinanceDetail(
  record: ordinances & { documentation_reports: documentation_reports[] },
  resolvedRelated: RelatedOrdinanceLink[]
): OrdinanceDetail {
  const meta = extractFileMeta(record.file_path);
  return {
    id: record.id,
    number: record.number,
    title: record.title,
    details: record.details,
    documentType: record.document_type,
    status: record.status,
    sponsor: record.sponsor,
    dateIssued: record.date_issued,
    dateEffectivity: record.date_effectivity,
    relatedOrdinances: record.related_ordinances,
    resolvedRelatedOrdinances: resolvedRelated,
    downloadCount: record.download_count ?? 0,
    isDeleted: record.is_deleted,
    hasFile: meta.hasFile,
    fileName: meta.fileName,
    documentationReports: record.documentation_reports.map(mapDocumentationReport)
  };
}

export function mapPublicOrdinanceDetail(
  record: ordinances & { documentation_reports: documentation_reports[] },
  resolvedRelated: RelatedOrdinanceLink[]
): PublicOrdinanceDetail {
  const full = mapOrdinanceDetail(record, resolvedRelated);
  return {
    id: full.id,
    number: full.number,
    title: full.title,
    details: full.details,
    documentType: full.documentType,
    status: full.status,
    sponsor: full.sponsor,
    dateIssued: full.dateIssued,
    dateEffectivity: full.dateEffectivity,
    relatedOrdinances: full.relatedOrdinances,
    resolvedRelatedOrdinances: full.resolvedRelatedOrdinances,
    downloadCount: full.downloadCount,
    hasFile: full.hasFile,
    fileName: full.fileName,
    documentationReports: full.documentationReports
  };
}

/**
 * Resolves references listed inside `ordinances.related_ordinances` (comma/semicolon/newline-separated
 * ordinance numbers or numeric IDs) into clickable links. Public calls filter to `is_deleted = false`.
 */
export async function resolveRelatedOrdinances(
  db: DbClient,
  rawRelated: string | null | undefined,
  currentOrdinanceId: number,
  activeOnly: boolean
): Promise<RelatedOrdinanceLink[]> {
  if (!rawRelated || !rawRelated.trim()) {
    return [];
  }

  const tokens = rawRelated
    .split(/[,;\n]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0 && token.length <= 100);

  if (tokens.length === 0) {
    return [];
  }

  const numericIds = tokens
    .map((t) => (/^\d+$/.test(t) ? Number(t) : null))
    .filter((n): n is number => n !== null && n > 0 && n !== currentOrdinanceId);

  const candidates = await db.ordinances.findMany({
    where: {
      ...(activeOnly ? { is_deleted: false } : {}),
      id: { not: currentOrdinanceId },
      OR: [
        { number: { in: tokens } },
        ...(numericIds.length > 0 ? [{ id: { in: numericIds } }] : [])
      ]
    },
    select: { id: true, number: true, title: true },
    take: 25
  });

  return candidates.map((item) => ({
    id: item.id,
    number: item.number,
    title: item.title
  }));
}
