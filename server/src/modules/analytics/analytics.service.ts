import type {
  AnalyticsBreakdownItem,
  AnalyticsDashboardResponse,
  AnalyticsRange,
  AnalyticsTrafficPoint
} from "@repo/shared";
import {
  ACTIVE_LOG_WHERE,
  ACTIVE_ORDINANCE_WHERE,
  USER_PUBLIC_SELECT,
  type DbClient
} from "../../core/database/index.js";
import { toUtcDateKey } from "../../core/utils/date-helpers.js";

function computeRangeStart(range: AnalyticsRange, now: Date): Date | null {
  const msPerDay = 24 * 60 * 60 * 1000;
  switch (range) {
    case "7d":
      return new Date(now.getTime() - 7 * msPerDay);
    case "30d":
      return new Date(now.getTime() - 30 * msPerDay);
    case "90d":
      return new Date(now.getTime() - 90 * msPerDay);
    case "12m":
      return new Date(now.getTime() - 365 * msPerDay);
    case "all":
    default:
      return null;
  }
}

function buildBreakdown(values: Array<string | null>): AnalyticsBreakdownItem[] {
  const counts = new Map<string, number>();
  for (const raw of values) {
    const label = raw && raw.trim().length > 0 ? raw.trim() : "Unspecified";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function buildActorName(
  user: { user_firstname: string; user_middlename: string; user_lastname: string } | null
): string | null {
  if (!user) return null;
  const parts = [user.user_firstname, user.user_middlename, user.user_lastname]
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  return parts.length > 0 ? parts.join(" ") : null;
}

export class AnalyticsService {
  constructor(private readonly db: DbClient) {}

  async getDashboard(range: AnalyticsRange): Promise<AnalyticsDashboardResponse> {
    const now = new Date();
    const rangeStart = computeRangeStart(range, now);

    const [
      activeOrdinancesRows,
      deletedOrdinancesCount,
      totalReportsCount,
      downloadSumResult,
      activeSponsorsCount,
      totalVisitsCount,
      periodViewers,
      topDownloadedRows,
      recentLogs
    ] = await Promise.all([
      this.db.ordinances.findMany({
        where: ACTIVE_ORDINANCE_WHERE,
        select: { status: true, document_type: true }
      }),
      this.db.ordinances.count({ where: { is_deleted: true } }),
      this.db.documentation_reports.count(),
      this.db.ordinances.aggregate({
        where: ACTIVE_ORDINANCE_WHERE,
        _sum: { download_count: true }
      }),
      this.db.sponsor.count({ where: { is_active: true } }),
      this.db.viewers.count(),
      this.db.viewers.findMany({
        where: rangeStart ? { timestamp: { gte: rangeStart } } : {},
        select: { timestamp: true },
        orderBy: { timestamp: "asc" }
      }),
      this.db.ordinances.findMany({
        where: ACTIVE_ORDINANCE_WHERE,
        orderBy: [{ download_count: "desc" }, { id: "desc" }],
        take: 5,
        select: {
          id: true,
          number: true,
          title: true,
          document_type: true,
          status: true,
          download_count: true
        }
      }),
      this.db.records_logs.findMany({
        where: ACTIVE_LOG_WHERE,
        orderBy: [{ timestamp: "desc" }, { id: "desc" }],
        take: 10,
        include: {
          users: { select: USER_PUBLIC_SELECT },
          ordinances: { select: { id: true, number: true } }
        }
      })
    ]);

    const byStatus = buildBreakdown(activeOrdinancesRows.map((r) => r.status));
    const byDocumentType = buildBreakdown(activeOrdinancesRows.map((r) => r.document_type));

    const trafficBuckets = new Map<string, number>();
    if (range === "7d" || range === "30d") {
      const days = range === "7d" ? 7 : 30;
      for (let i = days - 1; i >= 0; i -= 1) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        trafficBuckets.set(toUtcDateKey(d), 0);
      }
    }

    for (const v of periodViewers) {
      if (!v.timestamp) continue;
      const key =
        range === "12m" || range === "all"
          ? v.timestamp.toISOString().slice(0, 7)
          : toUtcDateKey(v.timestamp);
      trafficBuckets.set(key, (trafficBuckets.get(key) ?? 0) + 1);
    }

    const visitorTrend: AnalyticsTrafficPoint[] = Array.from(trafficBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, visits]) => ({ date, visits }));

    return {
      range,
      kpis: {
        activeOrdinances: activeOrdinancesRows.length,
        deletedOrdinances: deletedOrdinancesCount,
        totalDownloads: downloadSumResult._sum.download_count ?? 0,
        totalDocumentationReports: totalReportsCount,
        activeSponsors: activeSponsorsCount,
        totalVisits: totalVisitsCount,
        periodVisits: periodViewers.length
      },
      byStatus,
      byDocumentType,
      visitorTrend,
      topDownloadedOrdinances: topDownloadedRows.map((row) => ({
        id: row.id,
        number: row.number,
        title: row.title,
        documentType: row.document_type,
        status: row.status,
        downloadCount: row.download_count ?? 0
      })),
      recentActivity: recentLogs.map((log) => ({
        id: log.id,
        action: log.action,
        timestamp: log.timestamp ? log.timestamp.toISOString() : null,
        actorName: buildActorName(log.users),
        actorUsername: log.users?.username ?? null,
        ordinanceId: log.ordinance_id,
        ordinanceNumber: log.ordinances?.number ?? null
      }))
    };
  }
}
