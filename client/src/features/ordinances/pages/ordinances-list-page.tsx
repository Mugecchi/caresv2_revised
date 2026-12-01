import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import {
  COMMON_DOCUMENT_TYPES,
  COMMON_ORDINANCE_STATUSES,
  type OrdinanceSort,
  type OrdinanceSummary
} from "@repo/shared";
import {
  Download,
  FileText,
  Paperclip,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2
} from "lucide-react";
import { toast } from "sonner";
import { DocumentTypeBadge } from "@/components/domain/document-type-badge";
import { PaginationBar } from "@/components/domain/pagination-bar";
import { StatusBadge } from "@/components/domain/status-badge";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorAlert } from "@/components/feedback/error-alert";
import { TableRowSkeleton } from "@/components/feedback/loading-skeletons";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getApiErrorMessage } from "@/lib/api-client";
import { formatLegacyDate, formatNumber } from "@/lib/formatters";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import {
  fetchBackofficeOrdinances,
  restoreOrdinanceRequest,
  softDeleteOrdinanceRequest
} from "../api/ordinances.api";

type TabValue = "false" | "true";

export function OrdinancesListPage() {
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<TabValue>("false");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [sort, setSort] = useState<OrdinanceSort>("newest");
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState<OrdinanceSummary | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<OrdinanceSummary | null>(null);

  const debouncedSearch = useDebouncedValue(searchInput.trim(), 300);

  const queryParams = {
    page,
    limit: 15,
    deleted: tab,
    search: debouncedSearch || undefined,
    status: statusFilter || undefined,
    documentType: typeFilter || undefined,
    sort
  };

  const ordinancesQuery = useQuery({
    queryKey: queryKeys.ordinances.list(queryParams),
    queryFn: () => fetchBackofficeOrdinances(queryParams),
    placeholderData: (prev) => prev
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => softDeleteOrdinanceRequest(id),
    onSuccess: () => {
      toast.success("Ordinance moved to Trash.");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.ordinances.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.publicOrdinances.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to move ordinance to Trash."));
    }
  });

  const restoreMutation = useMutation({
    mutationFn: (id: number) => restoreOrdinanceRequest(id),
    onSuccess: () => {
      toast.success("Ordinance restored to active directory.");
      setRestoreTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.ordinances.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.publicOrdinances.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to restore ordinance."));
    }
  });

  const items = ordinancesQuery.data?.data ?? [];
  const pagination = ordinancesQuery.data?.pagination;
  const hasFilters = Boolean(debouncedSearch || statusFilter || typeFilter);

  function resetFilters(): void {
    setSearchInput("");
    setStatusFilter("");
    setTypeFilter("");
    setSort("newest");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Ordinances & Resolutions
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage published legislative records, attached documentation reports, and soft-deleted items.
          </p>
        </div>

        <Link
          to="/admin/ordinances/new"
          className={cn(buttonVariants({ variant: "default", size: "md" }), "shrink-0")}
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>New Ordinance</span>
        </Link>
      </div>

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
              <Tabs
                value={tab}
                onValueChange={(next) => {
                  setTab(next === "true" ? "true" : "false");
                  setPage(1);
                }}
              >
                <TabsList>
                  <TabsTrigger value="false">Active Records</TabsTrigger>
                  <TabsTrigger value="true">Trash (Soft-Deleted)</TabsTrigger>
                </TabsList>
              </Tabs>

              {hasFilters ? (
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  Clear filters
                </Button>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:items-center">
              <div className="relative sm:col-span-2 lg:flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <Input
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search number, title, sponsor..."
                  aria-label="Search ordinances"
                  className="w-full pl-9"
                />
              </div>

              <NativeSelect
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="lg:w-44 lg:shrink-0"
              >
                <option value="">All Statuses</option>
                {COMMON_ORDINANCE_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </NativeSelect>

              <NativeSelect
                aria-label="Filter by document type"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="lg:w-44 lg:shrink-0"
              >
                <option value="">All Types</option>
                {COMMON_DOCUMENT_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </NativeSelect>

              <NativeSelect
                aria-label="Sort ordinances"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as OrdinanceSort);
                  setPage(1);
                }}
                className="sm:col-span-2 lg:w-44 lg:shrink-0"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="most_downloaded">Most Downloaded</option>
                <option value="number_asc">Number (A–Z)</option>
                <option value="number_desc">Number (Z–A)</option>
              </NativeSelect>
            </div>
          </div>

          {ordinancesQuery.isError ? (
            <ErrorAlert
              title="Unable to load ordinances"
              message={getApiErrorMessage(ordinancesQuery.error)}
              onRetry={() => void ordinancesQuery.refetch()}
            />
          ) : ordinancesQuery.isLoading ? (
            <TableRowSkeleton rows={6} columns={6} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={
                tab === "true"
                  ? "Trash is empty"
                  : hasFilters
                    ? "No ordinances match your filters"
                    : "No ordinances recorded yet"
              }
              description={
                tab === "true"
                  ? "Soft-deleted legislative records appear here and can be restored anytime."
                  : hasFilters
                    ? "Try broadening your search terms or clearing active filters."
                    : "Create your first ordinance record to publish it to the citizen portal."
              }
              action={
                hasFilters ? (
                  <Button variant="outline" onClick={resetFilters}>
                    Clear filters
                  </Button>
                ) : tab === "false" ? (
                  <Link
                    to="/admin/ordinances/new"
                    className={cn(buttonVariants({ variant: "default" }))}
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Create Ordinance</span>
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-36">Number</TableHead>
                      <TableHead>Title & Sponsor</TableHead>
                      <TableHead className="w-32">Type</TableHead>
                      <TableHead className="w-28">Status</TableHead>
                      <TableHead className="w-32">Date Issued</TableHead>
                      <TableHead className="w-28 text-right">Files / DLs</TableHead>
                      <TableHead className="w-36 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-mono text-xs font-semibold text-primary">
                          {item.number ?? `#${item.id}`}
                        </TableCell>
                        <TableCell>
                          <Link
                            to={`/admin/ordinances/${item.id}`}
                            className="line-clamp-2 font-medium text-foreground hover:text-primary hover:underline"
                          >
                            {item.title ?? "Untitled Legislative Record"}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Sponsor: {item.sponsor ?? "Unspecified"}
                          </p>
                        </TableCell>
                        <TableCell>
                          <DocumentTypeBadge documentType={item.documentType} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={item.status} />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatLegacyDate(item.dateIssued, "—")}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                          <div className="inline-flex items-center gap-3">
                            <span
                              title={`${item.reportsCount} supporting report(s)`}
                              className="inline-flex items-center gap-1"
                            >
                              <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                              {item.reportsCount}
                            </span>
                            <span
                              title={`${item.downloadCount} public download(s)`}
                              className="inline-flex items-center gap-1"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              {formatNumber(item.downloadCount)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Link
                              to={`/admin/ordinances/${item.id}`}
                              aria-label={`Edit ${item.number ?? item.id}`}
                              className={cn(
                                buttonVariants({ variant: "ghost", size: "sm" })
                              )}
                            >
                              <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                              <span className="sr-only sm:not-sr-only">Edit</span>
                            </Link>
                            {tab === "false" ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label={`Move ${item.number ?? item.id} to Trash`}
                                className="text-destructive-text hover:bg-destructive-subtle hover:text-destructive-text"
                                onClick={() => setDeleteTarget(item)}
                              >
                                <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label={`Restore ${item.number ?? item.id}`}
                                className="text-primary hover:bg-primary-subtle"
                                onClick={() => setRestoreTarget(item)}
                              >
                                <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                                <span className="sr-only sm:not-sr-only">Restore</span>
                              </Button>
                            )}
                          </div>
                        </TableCell>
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
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Move ordinance to Trash?"
        description={`"${deleteTarget?.number ?? deleteTarget?.title ?? "This record"}" will be hidden from the public citizen portal immediately. All audit logs and attached documentation reports are preserved and the record can be restored later.`}
        confirmLabel="Move to Trash"
        pendingLabel="Moving..."
        tone="destructive"
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />

      <ConfirmDialog
        open={Boolean(restoreTarget)}
        onOpenChange={(open) => {
          if (!open) setRestoreTarget(null);
        }}
        title="Restore ordinance?"
        description={`"${restoreTarget?.number ?? restoreTarget?.title ?? "This record"}" will become visible again in the public citizen portal.`}
        confirmLabel="Restore Ordinance"
        pendingLabel="Restoring..."
        tone="primary"
        isPending={restoreMutation.isPending}
        onConfirm={() => {
          if (restoreTarget) restoreMutation.mutate(restoreTarget.id);
        }}
      />
    </div>
  );
}
