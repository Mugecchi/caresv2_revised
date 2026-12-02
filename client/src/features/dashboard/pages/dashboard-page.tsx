import { useState } from "react";
import { Link } from "react-router";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  Activity,
  ArrowRight,
  ClipboardList,
  Download,
  Eye,
  FileText,
  Paperclip,
  Plus,
  Trash2,
  UsersRound
} from "lucide-react";
import { ANALYTICS_RANGES, type AnalyticsRange } from "@repo/shared";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { DocumentTypeBadge } from "@/components/domain/document-type-badge";
import { KpiMetricCard } from "@/components/domain/kpi-metric-card";
import { StatusBadge } from "@/components/domain/status-badge";
import { ErrorAlert } from "@/components/feedback/error-alert";
import { useDashboardAnalytics } from "@/features/dashboard/hooks/use-dashboard-analytics";
import { isApiClientError } from "@/lib/api-client";
import { formatDateTime, formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";

const RANGE_LABELS: Record<AnalyticsRange, string> = {
  "7d": "7d",
  "30d": "30d",
  "90d": "90d",
  "12m": "12m",
  all: "All"
};

const RANGE_DESCRIPTIONS: Record<AnalyticsRange, string> = {
  "7d": "Last 7 Days",
  "30d": "Last 30 Days",
  "90d": "Last 90 Days",
  "12m": "Last 12 Months",
  all: "All Recorded History"
};

const CHART_SERIES_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)"
] as const;

function DashboardLoadingSkeleton() {
  return (
    <div aria-live="polite" aria-busy="true" className="space-y-6">
      <span className="sr-only">Loading executive dashboard analytics</span>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-[116px] w-full rounded-lg" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-[96px] w-full rounded-lg" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Skeleton className="h-[320px] w-full rounded-lg xl:col-span-7" />
        <Skeleton className="h-[320px] w-full rounded-lg xl:col-span-5" />
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Skeleton className="h-[320px] w-full rounded-lg xl:col-span-5" />
        <Skeleton className="h-[320px] w-full rounded-lg xl:col-span-7" />
      </div>
      <Skeleton className="h-[260px] w-full rounded-lg" />
    </div>
  );
}

export function DashboardPage() {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const dashboardQuery = useDashboardAnalytics(range);

  const data = dashboardQuery.data;
  const errorMessage = dashboardQuery.isError
    ? isApiClientError(dashboardQuery.error)
      ? dashboardQuery.error.message
      : "Unable to load analytics data right now. Please try again."
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-[1.375rem] font-bold tracking-tight text-foreground sm:text-2xl">
            Legislative Overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Archive inventory, public portal engagement, and recent staff activity.
            {dashboardQuery.isFetching && !dashboardQuery.isLoading ? (
              <span className="ml-2 text-xs font-medium text-primary">Refreshing...</span>
            ) : null}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Analytics timeframe"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border-subtle bg-secondary p-1"
          >
            {ANALYTICS_RANGES.map((option) => {
              const isSelected = option === range;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setRange(option)}
                  className={cn(
                    "min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    isSelected
                      ? "border border-border bg-card font-semibold text-primary shadow-xs"
                      : "border border-transparent text-subtle-foreground hover:text-foreground"
                  )}
                >
                  {RANGE_LABELS[option]}
                </button>
              );
            })}
          </div>

          <Button render={<Link to="/admin/ordinances/new" />} className="min-h-[40px]">
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            New Record
          </Button>
        </div>
      </div>

      {dashboardQuery.isError && errorMessage ? (
        <ErrorAlert
          title="Unable to load dashboard analytics"
          message={errorMessage}
          onRetry={() => void dashboardQuery.refetch()}
          isRetrying={dashboardQuery.isRefetching}
        />
      ) : dashboardQuery.isLoading || !data ? (
        <DashboardLoadingSkeleton />
      ) : (
        <>
          <section
            aria-label="Primary legislative KPIs"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <KpiMetricCard
              label="Active Records"
              value={data.kpis.activeOrdinances}
              icon={FileText}
              tone="primary"
              footnote="Published on public portal"
            />
            <KpiMetricCard
              label="Total Downloads"
              value={data.kpis.totalDownloads}
              icon={Download}
              tone="info"
              footnote="Cumulative primary file downloads"
            />
            <KpiMetricCard
              label={`Portal Visits (${RANGE_LABELS[data.range]})`}
              value={data.kpis.periodVisits}
              icon={Eye}
              tone="success"
              footnote={RANGE_DESCRIPTIONS[data.range]}
            />
            <KpiMetricCard
              label="Documentation Reports"
              value={data.kpis.totalDocumentationReports}
              icon={Paperclip}
              tone="neutral"
              footnote="Attached supporting documents"
            />
          </section>

          <section
            aria-label="Secondary archive metrics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <KpiMetricCard
              label="Total All-Time Visits"
              value={data.kpis.totalVisits}
              icon={Activity}
              tone="primary"
              compact
            />
            <KpiMetricCard
              label="Active Sponsors"
              value={data.kpis.activeSponsors}
              icon={UsersRound}
              tone="success"
              compact
            />
            <KpiMetricCard
              label="In Trash (Soft-Deleted)"
              value={data.kpis.deletedOrdinances}
              icon={Trash2}
              tone="warning"
              compact
            />
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <Card className="xl:col-span-7">
              <CardHeader>
                <CardTitle>
                  Public Portal Visits ({RANGE_DESCRIPTIONS[data.range]})
                </CardTitle>
                <CardDescription>
                  Daily deduplicated visits recorded on the public legislative portal.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.visitorTrend.length === 0 ? (
                  <div className="flex h-[240px] items-center justify-center rounded-md border border-dashed border-border bg-background/60 px-4 text-center text-sm text-muted-foreground">
                    No public portal visits recorded in this period.
                  </div>
                ) : (
                  <div className="h-[240px] w-full sm:h-[270px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={data.visitorTrend}
                        margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="caresVisitsFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.28} />
                            <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                          tickLine={false}
                          axisLine={{ stroke: "var(--border)" }}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                          tickLine={false}
                          axisLine={{ stroke: "var(--border)" }}
                        />
                        <RechartsTooltip
                          contentStyle={{
                            backgroundColor: "var(--popover)",
                            borderColor: "var(--border)",
                            borderRadius: "8px",
                            fontSize: "12px",
                            color: "var(--popover-foreground)"
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="visits"
                          name="Visits"
                          stroke="var(--chart-1)"
                          strokeWidth={2}
                          fill="url(#caresVisitsFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="xl:col-span-5">
              <CardHeader>
                <CardTitle>Active Records by Lifecycle Status</CardTitle>
                <CardDescription>
                  Distribution of published non-deleted records by status.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.byStatus.length === 0 ? (
                  <div className="flex h-[240px] items-center justify-center rounded-md border border-dashed border-border bg-background/60 px-4 text-center text-sm text-muted-foreground">
                    No active records yet.
                  </div>
                ) : (
                  <div className="h-[240px] w-full sm:h-[270px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={data.byStatus}
                        layout="vertical"
                        margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                          tickLine={false}
                          axisLine={{ stroke: "var(--border)" }}
                        />
                        <YAxis
                          type="category"
                          dataKey="label"
                          width={108}
                          tick={{ fontSize: 12, fill: "var(--subtle-foreground)" }}
                          tickLine={false}
                          axisLine={{ stroke: "var(--border)" }}
                        />
                        <RechartsTooltip
                          contentStyle={{
                            backgroundColor: "var(--popover)",
                            borderColor: "var(--border)",
                            borderRadius: "8px",
                            fontSize: "12px",
                            color: "var(--popover-foreground)"
                          }}
                        />
                        <Bar dataKey="count" name="Records" radius={[0, 4, 4, 0]}>
                          {data.byStatus.map((entry, index) => (
                            <Cell
                              key={entry.label}
                              fill={
                                CHART_SERIES_COLORS[index % CHART_SERIES_COLORS.length]
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <Card className="xl:col-span-5">
              <CardHeader>
                <CardTitle>Active Records by Document Type</CardTitle>
                <CardDescription>
                  Breakdown across all document types.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.byDocumentType.length === 0 ? (
                  <div className="flex h-[240px] items-center justify-center rounded-md border border-dashed border-border bg-background/60 px-4 text-center text-sm text-muted-foreground">
                    No document type breakdown available yet.
                  </div>
                ) : (
                  <div className="h-[240px] w-full sm:h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={data.byDocumentType}
                        margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 12, fill: "var(--subtle-foreground)" }}
                          tickLine={false}
                          axisLine={{ stroke: "var(--border)" }}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                          tickLine={false}
                          axisLine={{ stroke: "var(--border)" }}
                        />
                        <RechartsTooltip
                          contentStyle={{
                            backgroundColor: "var(--popover)",
                            borderColor: "var(--border)",
                            borderRadius: "8px",
                            fontSize: "12px",
                            color: "var(--popover-foreground)"
                          }}
                        />
                        <Bar dataKey="count" name="Records" radius={[4, 4, 0, 0]}>
                          {data.byDocumentType.map((entry, index) => (
                            <Cell
                              key={entry.label}
                              fill={
                                CHART_SERIES_COLORS[index % CHART_SERIES_COLORS.length]
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="xl:col-span-7 overflow-hidden">
              <CardHeader className="flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle>Top 5 Most Downloaded Records</CardTitle>
                  <CardDescription>
                    Highest public document downloads across active records.
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" render={<Link to="/admin/ordinances" />}>
                  All Records
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {data.topDownloadedOrdinances.length === 0 ? (
                  <div className="px-6 pb-6">
                    <div className="flex h-[200px] items-center justify-center rounded-md border border-dashed border-border bg-background/60 px-4 text-center text-sm text-muted-foreground">
                      No record downloads recorded yet.
                    </div>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-secondary">
                        <TableHead>Docket</TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Downloads</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.topDownloadedOrdinances.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="whitespace-nowrap font-mono text-xs font-medium">
                            <Link
                              to={`/admin/ordinances/${item.id}`}
                              className="text-primary hover:underline"
                            >
                              {item.number || `#${item.id}`}
                            </Link>
                          </TableCell>
                          <TableCell className="max-w-[260px]">
                            <Link
                              to={`/admin/ordinances/${item.id}`}
                              title={item.title ?? undefined}
                              className="line-clamp-1 font-medium text-foreground hover:text-primary"
                            >
                              {item.title || "Untitled Record"}
                            </Link>
                            {item.documentType ? (
                              <div className="mt-1">
                                <DocumentTypeBadge documentType={item.documentType} />
                              </div>
                            ) : null}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={item.status} />
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold tabular-nums">
                            {formatNumber(item.downloadCount)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </section>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardList
                    className="h-4 w-4 text-primary"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  Recent Audit Activity
                </CardTitle>
                <CardDescription>
                  Latest 10 recorded legislative and administrative actions.
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" render={<Link to="/admin/audit-logs" />}>
                View All Logs
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </Button>
            </CardHeader>
            <CardContent>
              {data.recentActivity.length === 0 ? (
                <div className="rounded-md border border-dashed border-border bg-background/60 px-4 py-8 text-center text-sm text-muted-foreground">
                  No audit activity recorded yet.
                </div>
              ) : (
                <ul className="divide-y divide-border-subtle">
                  {data.recentActivity.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm text-foreground">
                          {entry.action || "Recorded activity"}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="font-medium text-subtle-foreground">
                            {entry.actorName || "System / Deleted User"}
                          </span>
                          {entry.actorUsername ? (
                            <span className="font-mono">@{entry.actorUsername}</span>
                          ) : null}
                          {entry.ordinanceId ? (
                            <Link
                              to={`/admin/ordinances/${entry.ordinanceId}`}
                              className="inline-flex items-center rounded-sm border border-primary-subtle-border bg-primary-subtle px-1.5 py-0.5 font-mono text-[11px] font-medium text-primary hover:underline"
                            >
                              {entry.ordinanceNumber || `Record #${entry.ordinanceId}`}
                            </Link>
                          ) : null}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                        {formatDateTime(entry.timestamp)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
