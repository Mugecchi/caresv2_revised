import {
  AUDIT_ACTION_PREFIXES,
  type BackofficeOrdinancesQuery,
  type CreateOrdinanceBody,
  type OrdinanceDeleteResult,
  type OrdinanceDetail,
  type OrdinanceSummary,
  type PaginationMeta,
  type UpdateOrdinanceBody
} from "@repo/shared";
import type { DbClient, Prisma } from "../../core/database/index.js";
import { NotFoundError } from "../../core/errors/app-error.js";
import { writeAuditLog } from "../../core/utils/audit-writer.js";
import {
  resolveStoredFilePath,
  safeUnlinkStoredFile,
  saveUploadedFile,
  type ResolvedStoredFile
} from "../../core/utils/file-security.js";
import { buildPaginationMeta } from "../../core/utils/pagination.js";
import {
  buildOrdinanceOrderBy,
  buildOrdinanceSearchWhere
} from "../public/public.service.js";
import {
  mapOrdinanceDetail,
  mapOrdinanceSummary,
  resolveRelatedOrdinances
} from "./ordinances.mapper.js";

export class OrdinancesService {
  constructor(
    private readonly db: DbClient,
    private readonly uploadsDir: string
  ) {}

  async list(
    query: BackofficeOrdinancesQuery
  ): Promise<{ items: OrdinanceSummary[]; pagination: PaginationMeta }> {
    const deletedClause: Prisma.ordinancesWhereInput =
      query.deleted === "true"
        ? { is_deleted: true }
        : query.deleted === "all"
          ? {}
          : { is_deleted: false };

    const where: Prisma.ordinancesWhereInput = {
      ...deletedClause,
      ...buildOrdinanceSearchWhere(query)
    };

    const skip = (query.page - 1) * query.limit;
    const [total, rows] = await Promise.all([
      this.db.ordinances.count({ where }),
      this.db.ordinances.findMany({
        where,
        orderBy: buildOrdinanceOrderBy(query.sort),
        skip,
        take: query.limit,
        include: {
          _count: {
            select: { documentation_reports: true }
          }
        }
      })
    ]);

    return {
      items: rows.map(mapOrdinanceSummary),
      pagination: buildPaginationMeta(query.page, query.limit, total)
    };
  }

  async getById(id: number): Promise<OrdinanceDetail> {
    const record = await this.db.ordinances.findUnique({
      where: { id },
      include: {
        documentation_reports: {
          orderBy: { id: "asc" }
        }
      }
    });

    if (!record) {
      throw new NotFoundError("Ordinance not found.");
    }

    const related = await resolveRelatedOrdinances(
      this.db,
      record.related_ordinances,
      record.id,
      false
    );

    return mapOrdinanceDetail(record, related);
  }

  async prepareFileStream(
    id: number
  ): Promise<{ file: ResolvedStoredFile; downloadFileName: string }> {
    const record = await this.db.ordinances.findUnique({
      where: { id },
      select: { id: true, number: true, file_path: true }
    });

    if (!record) {
      throw new NotFoundError("Ordinance not found.");
    }

    const file = await resolveStoredFilePath(this.uploadsDir, record.file_path);
    const labelPrefix = record.number
      ? record.number.replace(/[^a-zA-Z0-9._-]+/g, "_")
      : `ordinance_${record.id}`;
    return {
      file,
      downloadFileName: `${labelPrefix}${file.extension || ""}`
    };
  }

  async create(
    actorId: number,
    input: CreateOrdinanceBody,
    file?: Express.Multer.File
  ): Promise<OrdinanceDetail> {
    let savedPath: string | null = null;
    if (file) {
      savedPath = await saveUploadedFile(this.uploadsDir, file, "ordinance");
    }

    try {
      const created = await this.db.$transaction(async (tx) => {
        const record = await tx.ordinances.create({
          data: {
            title: input.title,
            number: input.number,
            document_type: input.documentType,
            status: input.status,
            date_issued: input.dateIssued ?? null,
            date_effectivity: input.dateEffectivity ?? null,
            sponsor: input.sponsor ?? null,
            related_ordinances: input.relatedOrdinances ?? null,
            details: input.details ?? null,
            file_path: savedPath,
            is_deleted: false,
            download_count: 0
          },
          include: {
            documentation_reports: true
          }
        });

        await writeAuditLog(tx, {
          userId: actorId,
          ordinanceId: record.id,
          action: `${AUDIT_ACTION_PREFIXES.ORDINANCE_CREATED} ${record.number ?? `#${record.id}`}`
        });

        return record;
      });

      const related = await resolveRelatedOrdinances(
        this.db,
        created.related_ordinances,
        created.id,
        false
      );

      return mapOrdinanceDetail(created, related);
    } catch (err) {
      if (savedPath) {
        await safeUnlinkStoredFile(this.uploadsDir, savedPath);
      }
      throw err;
    }
  }

  async update(
    actorId: number,
    id: number,
    input: UpdateOrdinanceBody,
    file?: Express.Multer.File
  ): Promise<OrdinanceDetail> {
    const existing = await this.db.ordinances.findUnique({
      where: { id },
      select: { id: true, number: true, file_path: true }
    });

    if (!existing) {
      throw new NotFoundError("Ordinance not found.");
    }

    let newSavedPath: string | null = null;
    if (file) {
      newSavedPath = await saveUploadedFile(this.uploadsDir, file, "ordinance");
    }

    const nextFilePath =
      newSavedPath !== null
        ? newSavedPath
        : input.removeFile === true
          ? null
          : undefined;

    try {
      const updated = await this.db.$transaction(async (tx) => {
        const record = await tx.ordinances.update({
          where: { id },
          data: {
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.number !== undefined ? { number: input.number } : {}),
            ...(input.documentType !== undefined
              ? { document_type: input.documentType }
              : {}),
            ...(input.status !== undefined ? { status: input.status } : {}),
            ...(input.dateIssued !== undefined ? { date_issued: input.dateIssued } : {}),
            ...(input.dateEffectivity !== undefined
              ? { date_effectivity: input.dateEffectivity }
              : {}),
            ...(input.sponsor !== undefined ? { sponsor: input.sponsor } : {}),
            ...(input.relatedOrdinances !== undefined
              ? { related_ordinances: input.relatedOrdinances }
              : {}),
            ...(input.details !== undefined ? { details: input.details } : {}),
            ...(nextFilePath !== undefined ? { file_path: nextFilePath } : {})
          },
          include: {
            documentation_reports: { orderBy: { id: "asc" } }
          }
        });

        await writeAuditLog(tx, {
          userId: actorId,
          ordinanceId: record.id,
          action: `${AUDIT_ACTION_PREFIXES.ORDINANCE_UPDATED} ${record.number ?? `#${record.id}`}`
        });

        return record;
      });

      if (
        existing.file_path &&
        (newSavedPath !== null || input.removeFile === true) &&
        existing.file_path !== newSavedPath
      ) {
        await safeUnlinkStoredFile(this.uploadsDir, existing.file_path);
      }

      const related = await resolveRelatedOrdinances(
        this.db,
        updated.related_ordinances,
        updated.id,
        false
      );

      return mapOrdinanceDetail(updated, related);
    } catch (err) {
      if (newSavedPath) {
        await safeUnlinkStoredFile(this.uploadsDir, newSavedPath);
      }
      throw err;
    }
  }

  async softDelete(actorId: number, id: number): Promise<OrdinanceDeleteResult> {
    const existing = await this.db.ordinances.findUnique({
      where: { id },
      select: { id: true, number: true, is_deleted: true }
    });

    if (!existing) {
      throw new NotFoundError("Ordinance not found.");
    }

    const updated = await this.db.$transaction(async (tx) => {
      const record = await tx.ordinances.update({
        where: { id },
        data: { is_deleted: true },
        select: { id: true, is_deleted: true, number: true }
      });

      await writeAuditLog(tx, {
        userId: actorId,
        ordinanceId: record.id,
        action: `${AUDIT_ACTION_PREFIXES.ORDINANCE_SOFT_DELETED} ${record.number ?? `#${record.id}`}`
      });

      return record;
    });

    return { id: updated.id, isDeleted: updated.is_deleted };
  }

  async restore(actorId: number, id: number): Promise<OrdinanceDeleteResult> {
    const existing = await this.db.ordinances.findUnique({
      where: { id },
      select: { id: true, number: true, is_deleted: true }
    });

    if (!existing) {
      throw new NotFoundError("Ordinance not found.");
    }

    const updated = await this.db.$transaction(async (tx) => {
      const record = await tx.ordinances.update({
        where: { id },
        data: { is_deleted: false },
        select: { id: true, is_deleted: true, number: true }
      });

      await writeAuditLog(tx, {
        userId: actorId,
        ordinanceId: record.id,
        action: `${AUDIT_ACTION_PREFIXES.ORDINANCE_RESTORED} ${record.number ?? `#${record.id}`}`
      });

      return record;
    });

    return { id: updated.id, isDeleted: updated.is_deleted };
  }
}
