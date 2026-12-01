import {
  AUDIT_CSV_HEADERS,
  AUDIT_EXPORT_MAX_ROWS,
  type AuditLogDto,
  type AuditLogsExportQuery,
  type AuditLogsQuery,
  type CanonicalRole,
  type PaginationMeta
} from "@repo/shared";
import {
  ACTIVE_LOG_WHERE,
  USER_PUBLIC_SELECT,
  type DbClient,
  type Prisma
} from "../../core/database/index.js";
import { ForbiddenError, NotFoundError } from "../../core/errors/app-error.js";
import { buildCsvDocument } from "../../core/utils/csv.js";
import { buildPaginationMeta } from "../../core/utils/pagination.js";

function parseDateBoundary(raw: string, endOfDay: boolean): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return new Date(`${raw}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
  }
  return new Date(raw);
}

function buildFullName(user: {
  user_firstname: string;
  user_middlename: string;
  user_lastname: string;
}): string {
  return [user.user_firstname, user.user_middlename, user.user_lastname]
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .join(" ");
}

function buildAuditWhere(
  filters: AuditLogsExportQuery,
  actorRole: CanonicalRole
): Prisma.records_logsWhereInput {
  if (filters.includeArchived === "true" && actorRole !== "admin") {
    throw new ForbiddenError("Only administrators can view or export archived audit logs.");
  }

  const andClauses: Prisma.records_logsWhereInput[] = [];

  if (filters.includeArchived !== "true") {
    andClauses.push(ACTIVE_LOG_WHERE);
  }

  if (filters.search) {
    andClauses.push({
      action: { contains: filters.search }
    });
  }

  if (filters.userId !== undefined) {
    andClauses.push({ user_id: filters.userId });
  }

  if (filters.ordinanceId !== undefined) {
    andClauses.push({ ordinance_id: filters.ordinanceId });
  }

  if (filters.dateFrom || filters.dateTo) {
    const timestampFilter: Prisma.DateTimeNullableFilter = {};
    if (filters.dateFrom) {
      timestampFilter.gte = parseDateBoundary(filters.dateFrom, false);
    }
    if (filters.dateTo) {
      timestampFilter.lte = parseDateBoundary(filters.dateTo, true);
    }
    andClauses.push({ timestamp: timestampFilter });
  }

  return andClauses.length > 0 ? { AND: andClauses } : {};
}

export class AuditLogsService {
  constructor(private readonly db: DbClient) {}

  async list(
    query: AuditLogsQuery,
    actorRole: CanonicalRole
  ): Promise<{ items: AuditLogDto[]; pagination: PaginationMeta }> {
    const where = buildAuditWhere(query, actorRole);
    const skip = (query.page - 1) * query.limit;

    const [total, rows] = await Promise.all([
      this.db.records_logs.count({ where }),
      this.db.records_logs.findMany({
        where,
        orderBy: [{ timestamp: "desc" }, { id: "desc" }],
        skip,
        take: query.limit,
        include: {
          users: { select: USER_PUBLIC_SELECT },
          ordinances: { select: { id: true, number: true, title: true } }
        }
      })
    ]);

    const items: AuditLogDto[] = rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      actor: row.users
        ? {
            id: row.users.id,
            username: row.users.username,
            fullName: buildFullName(row.users)
          }
        : null,
      ordinanceId: row.ordinance_id,
      ordinance: row.ordinances
        ? {
            id: row.ordinances.id,
            number: row.ordinances.number,
            title: row.ordinances.title
          }
        : null,
      action: row.action,
      timestamp: row.timestamp ? row.timestamp.toISOString() : null,
      deletedAt: row.deleted_at ? row.deleted_at.toISOString() : null
    }));

    return {
      items,
      pagination: buildPaginationMeta(query.page, query.limit, total)
    };
  }

  async exportCsv(
    query: AuditLogsExportQuery,
    actorRole: CanonicalRole
  ): Promise<string> {
    const where = buildAuditWhere(query, actorRole);

    const rows = await this.db.records_logs.findMany({
      where,
      orderBy: [{ timestamp: "desc" }, { id: "desc" }],
      take: AUDIT_EXPORT_MAX_ROWS,
      include: {
        users: { select: USER_PUBLIC_SELECT },
        ordinances: { select: { id: true, number: true, title: true } }
      }
    });

    const csvRows = rows.map((row) => [
      row.id,
      row.timestamp ? row.timestamp.toISOString() : "",
      row.users?.username ?? "",
      row.users ? buildFullName(row.users) : "",
      row.ordinance_id ?? "",
      row.ordinances?.number ?? "",
      row.ordinances?.title ?? "",
      row.action ?? "",
      row.deleted_at ? row.deleted_at.toISOString() : ""
    ]);

    return buildCsvDocument(AUDIT_CSV_HEADERS, csvRows);
  }

  async archive(id: number): Promise<{ id: number; deletedAt: string }> {
    const existing = await this.db.records_logs.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError("Audit log record not found.");
    }

    const now = new Date();
    const updated = await this.db.records_logs.update({
      where: { id },
      data: { deleted_at: now }
    });

    return {
      id: updated.id,
      deletedAt: (updated.deleted_at ?? now).toISOString()
    };
  }

  async restore(id: number): Promise<{ id: number; deletedAt: null }> {
    const existing = await this.db.records_logs.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError("Audit log record not found.");
    }

    const updated = await this.db.records_logs.update({
      where: { id },
      data: { deleted_at: null }
    });

    return {
      id: updated.id,
      deletedAt: null
    };
  }
}
