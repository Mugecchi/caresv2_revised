import {
  AUDIT_ACTION_PREFIXES,
  type CreateDocumentationReportBody,
  type DocumentationReportDto,
  type UpdateDocumentationReportBody
} from "@repo/shared";
import type { DbClient } from "../../core/database/index.js";
import { BadRequestError, NotFoundError } from "../../core/errors/app-error.js";
import { writeAuditLog } from "../../core/utils/audit-writer.js";
import {
  resolveStoredFilePath,
  safeUnlinkStoredFile,
  saveUploadedFile,
  type ResolvedStoredFile
} from "../../core/utils/file-security.js";
import { mapDocumentationReport } from "../ordinances/ordinances.mapper.js";

export class DocumentationReportsService {
  constructor(
    private readonly db: DbClient,
    private readonly uploadsDir: string
  ) {}

  async listByOrdinance(ordinanceId: number): Promise<DocumentationReportDto[]> {
    const parent = await this.db.ordinances.findUnique({
      where: { id: ordinanceId },
      select: { id: true }
    });
    if (!parent) {
      throw new NotFoundError("Ordinance not found.");
    }

    const rows = await this.db.documentation_reports.findMany({
      where: { ordinance_id: ordinanceId },
      orderBy: { id: "asc" }
    });

    return rows.map(mapDocumentationReport);
  }

  async create(
    actorId: number,
    ordinanceId: number,
    input: CreateDocumentationReportBody,
    file?: Express.Multer.File
  ): Promise<DocumentationReportDto> {
    if (!file) {
      throw new BadRequestError("Documentation report file is required.");
    }

    const parent = await this.db.ordinances.findUnique({
      where: { id: ordinanceId },
      select: { id: true, number: true }
    });
    if (!parent) {
      throw new NotFoundError("Ordinance not found.");
    }

    const savedPath = await saveUploadedFile(this.uploadsDir, file, "report");

    try {
      const created = await this.db.$transaction(async (tx) => {
        const record = await tx.documentation_reports.create({
          data: {
            ordinance_id: ordinanceId,
            related_documents: input.relatedDocuments,
            filepath: savedPath
          }
        });

        await writeAuditLog(tx, {
          userId: actorId,
          ordinanceId: parent.id,
          action: `${AUDIT_ACTION_PREFIXES.REPORT_UPLOADED} "${input.relatedDocuments}" for ${parent.number ?? `#${parent.id}`}`
        });

        return record;
      });

      return mapDocumentationReport(created);
    } catch (err) {
      await safeUnlinkStoredFile(this.uploadsDir, savedPath);
      throw err;
    }
  }

  async update(
    actorId: number,
    id: number,
    input: UpdateDocumentationReportBody,
    file?: Express.Multer.File
  ): Promise<DocumentationReportDto> {
    const existing = await this.db.documentation_reports.findUnique({
      where: { id }
    });

    if (!existing) {
      throw new NotFoundError("Documentation report not found.");
    }

    let newSavedPath: string | null = null;
    if (file) {
      newSavedPath = await saveUploadedFile(this.uploadsDir, file, "report");
    }

    try {
      const updated = await this.db.$transaction(async (tx) => {
        const record = await tx.documentation_reports.update({
          where: { id },
          data: {
            ...(input.relatedDocuments !== undefined
              ? { related_documents: input.relatedDocuments }
              : {}),
            ...(newSavedPath !== null ? { filepath: newSavedPath } : {})
          }
        });

        await writeAuditLog(tx, {
          userId: actorId,
          ordinanceId: existing.ordinance_id,
          action: `${AUDIT_ACTION_PREFIXES.REPORT_UPDATED} #${record.id} ("${record.related_documents ?? "Untitled"}")`
        });

        return record;
      });

      if (existing.filepath && newSavedPath && existing.filepath !== newSavedPath) {
        await safeUnlinkStoredFile(this.uploadsDir, existing.filepath);
      }

      return mapDocumentationReport(updated);
    } catch (err) {
      if (newSavedPath) {
        await safeUnlinkStoredFile(this.uploadsDir, newSavedPath);
      }
      throw err;
    }
  }

  async delete(actorId: number, id: number): Promise<{ id: number }> {
    const existing = await this.db.documentation_reports.findUnique({
      where: { id }
    });

    if (!existing) {
      throw new NotFoundError("Documentation report not found.");
    }

    await this.db.$transaction(async (tx) => {
      await tx.documentation_reports.delete({ where: { id } });
      await writeAuditLog(tx, {
        userId: actorId,
        ordinanceId: existing.ordinance_id,
        action: `${AUDIT_ACTION_PREFIXES.REPORT_DELETED} #${existing.id} ("${existing.related_documents ?? "Untitled"}")`
      });
    });

    if (existing.filepath) {
      await safeUnlinkStoredFile(this.uploadsDir, existing.filepath);
    }

    return { id: existing.id };
  }

  async prepareDownload(
    id: number
  ): Promise<{ file: ResolvedStoredFile; downloadFileName: string }> {
    const report = await this.db.documentation_reports.findUnique({
      where: { id }
    });

    if (!report) {
      throw new NotFoundError("Documentation report not found.");
    }

    const file = await resolveStoredFilePath(this.uploadsDir, report.filepath);
    const labelBase = report.related_documents
      ? report.related_documents.slice(0, 60).replace(/[^a-zA-Z0-9._-]+/g, "_")
      : `report_${report.id}`;

    return {
      file,
      downloadFileName: `${labelBase}${file.extension || ""}`
    };
  }
}
