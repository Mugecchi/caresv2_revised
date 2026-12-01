import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import type { AuditLogDto } from "@repo/shared";
import {
  Archive,
  ClipboardList,
  Download,
  RotateCcw,
  Search
} from "lucide-react";
import { toast } from "sonner";
import { PaginationBar } from "@/components/domain/pagination-bar";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorAlert } from "@/components/feedback/error-alert";
import { TableRowSkeleton } from "@/components/feedback/loading-skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getApiErrorMessage } from "@/lib/api-client";
import { formatDateTime } from "@/lib/formatters";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import {
  archiveAuditLogRequest,
  buildAuditLogsExportUrl,
  fetchAuditLogs,
  restoreAuditLogRequest
} from "../api/audit-logs.api";

export function AuditLogsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "admin";

  const [searchInput, setSearchInput] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [archiveTarget, setArchiveTarget] = useState<AuditLogDto | null>(null);

  const debouncedSearch = useDebouncedValue(searchInput.trim(), 300);

  const filterParams = {
    search: debouncedSearch || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    includeArchived: (isAdmin && includeArchived ? "true" : "false") as "true" | "false"
  };

  const queryParams = {
    ...filterParams,
    page,
    limit: 20
  };

  const logsQuery = useQuery({
    queryKey: queryKeys.auditLogs.list(queryParams),
    queryFn: () => fetchAuditLogs(queryParams),
    placeholderData: (prev) => prev
  });

  const archiveMutation = useMutation({
    mutationFn: (id: number) => archiveAuditLogRequest(id),
    onSuccess: () => {
      toast.success("Audit log archived.");
      setArchiveTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const restoreMutation = useMutation({
    mutationFn: (id: number) => restoreAuditLogRequest(id),
    onSuccess: () => {
      toast.success("Audit log restored.");
      void queryClient.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const items = logsQuery.data?.data ?? [];
  const pagination = logsQuery.data?.pagination;
  const exportUrl = buildAuditLogsExportUrl(filterParams);
  const hasFilters = Boolean(debouncedSearch || dateFrom || dateTo || includeArchived);

  function resetFilters(): void {
    setSearchInput("");
    setDateFrom("");
    setDateTo("");
    setIncludeArchived(false);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Audit Trail
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Immutable operational history of legislative record mutations and administrative events.
          </p>
        </div>

        <a
          href={exportUrl}
          className={cn(buttonVariants({ variant: "outline", size: "md" }), "shrink-0")}
        >
          <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Export CSV</span>
        </a>
      </div>

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
            <div className="space-y-1 lg:min-w-64 lg:flex-1">
              <Label htmlFor="audit-search" className="text-xs text-muted-foreground">
                Action Keyword
              </Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="audit-search"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter by action text..."
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="audit-from" className="text-xs text-muted-foreground">
                From Date
              </Label>
              <Input
                id="audit-from"
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="audit-to" className="text-xs text-muted-foreground">
                To Date
              </Label>
              <Input
                id="audit-to"
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            {isAdmin ? (
              <div className="flex items-center gap-2.5 rounded-md border border-border px-3 py-2">
                <Switch
                  id="audit-archived-toggle"
                  checked={includeArchived}
                  onCheckedChange={(checked) => {
                    setIncludeArchived(checked);
                    setPage(1);
                  }}
                />
                <Label htmlFor="audit-archived-toggle" className="cursor-pointer text-xs">
                  Include Archived
                </Label>
              </div>
            ) : null}

            {hasFilters ? (
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                Clear
              </Button>
            ) : null}
          </div>

          {logsQuery.isError ? (
            <ErrorAlert
              title="Unable to load audit logs"
              message={getApiErrorMessage(logsQuery.error)}
              onRetry={() => void logsQuery.refetch()}
            />
          ) : logsQuery.isLoading ? (
            <TableRowSkeleton rows={8} columns={5} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No audit records found"
              description={
                hasFilters
                  ? "No audit entries match the selected filters."
                  : "Legislative and account mutations will automatically appear here."
              }
              action={
                hasFilters ? (
                  <Button type="button" variant="outline" onClick={resetFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-44">Timestamp</TableHead>
                      <TableHead className="w-48">Actor</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead className="w-44">Ordinance</TableHead>
                      {isAdmin ? (
                        <TableHead className="w-28 text-right">Archive</TableHead>
                      ) : null}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((log) => (
                      <TableRow
                        key={log.id}
                        className={log.deletedAt ? "bg-muted/40 opacity-80" : undefined}
                      >
                        <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                          {formatDateTime(log.timestamp)}
                        </TableCell>
                        <TableCell>
                          {log.actor ? (
                            <div>
                              <p className="text-sm font-medium text-foreground">
                                {log.actor.fullName}
                              </p>
                              <p className="font-mono text-xs text-muted-foreground">
                                @{log.actor.username}
                              </p>
                            </div>
                          ) : (
                            <span className="text-xs italic text-muted-foreground">
                              System / Removed User
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm text-foreground">
                              {log.action ?? "—"}
                            </span>
                            {log.deletedAt ? (
                              <Badge variant="secondary">Archived</Badge>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>
                          {log.ordinance ? (
                            <Link
                              to={`/admin/ordinances/${log.ordinance.id}`}
                              className="font-mono text-xs font-medium text-primary hover:underline"
                            >
                              {log.ordinance.number ?? `#${log.ordinance.id}`}
                            </Link>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        {isAdmin ? (
                          <TableCell className="text-right">
                            {log.deletedAt ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={restoreMutation.isPending}
                                onClick={() => restoreMutation.mutate(log.id)}
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Restore</span>
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label={`Archive log #${log.id}`}
                                onClick={() => setArchiveTarget(log)}
                              >
                                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Archive</span>
                              </Button>
                            )}
                          </TableCell>
                        ) : null}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {pagination && pagination.totalPages > 1 ? (
                <PaginationBar
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  total={pagination.total}
                  limit={pagination.limit}
                  onPageChange={setPage}
                />
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null);
        }}
        title="Archive audit log entry?"
        description="Archived audit records are soft-hidden from staff views and default exports, and remain recoverable by administrators."
        confirmLabel="Archive Entry"
        pendingLabel="Archiving..."
        tone="primary"
        isPending={archiveMutation.isPending}
        onConfirm={() => {
          if (archiveTarget) archiveMutation.mutate(archiveTarget.id);
        }}
      />
    </div>
  );
}
