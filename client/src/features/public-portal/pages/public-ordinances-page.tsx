import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  FileSearch,
  Landmark,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X
} from "lucide-react";
import {
  COMMON_DOCUMENT_TYPES,
  ORDINANCE_SORT_OPTIONS,
  PUBLIC_DEFAULT_PAGE_SIZE,
  type OrdinanceSortOption,
  type PublicOrdinancesQueryInput
} from "@repo/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from "@/components/ui/sheet";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorAlert } from "@/components/feedback/error-alert";
import { OrdinanceDirectorySkeleton } from "@/components/feedback/loading-skeletons";
import { PaginationBar } from "@/components/feedback/pagination-bar";
import { OrdinanceCard } from "@/features/public-portal/components/ordinance-card";
import { RecordsOrbitCube } from "@/features/public-portal/components/records-orbit-cube";
import {
  usePublicFacets,
  usePublicOrdinances
} from "@/features/public-portal/hooks/use-public-portal";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { isApiClientError } from "@/lib/api-client";
import { formatNumber } from "@/lib/formatters";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

const SORT_LABELS: Record<OrdinanceSortOption, string> = {
  newest: "Date issued (Newest)",
  oldest: "Date issued (Oldest)",
  number_asc: "Document number (A-Z)",
  number_desc: "Document number (Z-A)",
  most_downloaded: "Most downloaded"
};

function parseSortParam(raw: string | null): OrdinanceSortOption {
  if (raw && (ORDINANCE_SORT_OPTIONS as readonly string[]).includes(raw)) {
    return raw as OrdinanceSortOption;
  }
  return "newest";
}

function parsePositiveIntParam(raw: string | null, fallback: number): number {
  if (!raw) {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function PublicOrdinancesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const urlSearch = searchParams.get("search") ?? "";
  const status = searchParams.get("status") ?? "";
  const documentType = searchParams.get("documentType") ?? "";
  const sponsor = searchParams.get("sponsor") ?? "";
  const year = searchParams.get("year") ?? "";
  const sort = parseSortParam(searchParams.get("sort"));
  const page = parsePositiveIntParam(searchParams.get("page"), 1);
  const limit = parsePositiveIntParam(
    searchParams.get("limit"),
    PUBLIC_DEFAULT_PAGE_SIZE
  );

  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 300);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    if (trimmed === urlSearch) {
      return;
    }
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (trimmed.length > 0) {
          next.set("search", trimmed);
        } else {
          next.delete("search");
        }
        next.delete("page");
        return next;
      },
      { replace: true }
    );
  }, [debouncedSearch, urlSearch, setSearchParams]);

  const queryParams: PublicOrdinancesQueryInput = useMemo(
    () => ({
      page,
      limit,
      sort,
      search: urlSearch || undefined,
      status: status || undefined,
      documentType: documentType || undefined,
      sponsor: sponsor || undefined,
      year: year || undefined
    }),
    [page, limit, sort, urlSearch, status, documentType, sponsor, year]
  );

  const ordinancesQuery = usePublicOrdinances(queryParams);
  const orbitRecordsQuery = usePublicOrdinances({
    page: 1,
    limit: 6,
    sort: "newest"
  });
  const facetsQuery = usePublicFacets();

  const facets = facetsQuery.data;
  const quickDocTypes =
    facets && facets.documentTypes.length > 0
      ? facets.documentTypes
      : COMMON_DOCUMENT_TYPES;
  const totalPublishedCount =
    orbitRecordsQuery.data?.pagination.total ?? ordinancesQuery.data?.pagination.total ?? null;
  const yearRangeLabel = useMemo(() => {
    const years = facets?.years ?? [];
    if (years.length === 0) return null;
    if (years.length === 1) return years[0] ?? null;
    const newest = years[0];
    const oldest = years[years.length - 1];
    return oldest && newest && oldest !== newest ? `${oldest} to ${newest}` : newest ?? null;
  }, [facets?.years]);

  function updateFilterParam(key: string, value: string) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value.trim().length > 0) {
        next.set(key, value.trim());
      } else {
        next.delete(key);
      }
      if (key !== "page") {
        next.delete("page");
      }
      return next;
    });
  }

  function handlePageChange(nextPage: number) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextPage <= 1) {
        next.delete("page");
      } else {
        next.set("page", String(nextPage));
      }
      return next;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleResetFilters() {
    setSearchInput("");
    setSearchParams({});
  }

  const activeFilters = useMemo(() => {
    const chips: Array<{ key: string; label: string; value: string }> = [];
    if (urlSearch) {
      chips.push({ key: "search", label: "Search", value: urlSearch });
    }
    if (status) {
      chips.push({ key: "status", label: "Status", value: status });
    }
    if (documentType) {
      chips.push({ key: "documentType", label: "Type", value: documentType });
    }
    if (sponsor) {
      chips.push({ key: "sponsor", label: "Sponsor", value: sponsor });
    }
    if (year) {
      chips.push({ key: "year", label: "Year", value: year });
    }
    return chips;
  }, [urlSearch, status, documentType, sponsor, year]);

  const activeFacetCount = [status, documentType, sponsor, year].filter(Boolean).length;
  const hasAnyFilter = activeFilters.length > 0;

  const ordinances = ordinancesQuery.data?.data ?? [];
  const pagination = ordinancesQuery.data?.pagination;
  const errorMessage = ordinancesQuery.isError
    ? isApiClientError(ordinancesQuery.error)
      ? ordinancesQuery.error.message
      : "Unable to load public records right now. Please try again."
    : null;

  function handleDownloadRefresh() {
    window.setTimeout(() => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.publicOrdinances.lists()
      });
    }, 1000);
  }

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-xl border border-border bg-card/95 p-5 shadow-sm sm:p-7 lg:p-8">
        <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-8">
          <div className="space-y-5 lg:col-span-7">
            <div className="space-y-3">
              <p className="inline-flex items-center gap-2 rounded-md border border-primary-subtle-border bg-primary-subtle px-2.5 py-1 text-xs font-semibold text-sidebar-accent-foreground">
                <Landmark className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>City Government of Cauayan, Isabela</span>
              </p>

              <h1 className="text-[1.75rem] font-bold leading-[1.15] tracking-tight text-foreground sm:text-[2.25rem] lg:text-[2.5rem]">
                Cauayan City Public Records,{" "}
                <span className="text-primary-active">Open to Every Citizen.</span>
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-subtle-foreground sm:text-[0.96875rem]">
                Find official ordinances, executive orders, office orders, resolutions, and
                memorandums published through the Cauayan Archiving and Records System (CARES).
              </p>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                updateFilterParam("search", searchInput);
              }}
              className="flex flex-col gap-2.5 sm:flex-row"
            >
              <div className="relative flex-1">
                <label htmlFor="public-ordinance-search" className="sr-only">
                  Search records by title, number, sponsor, or keyword
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <Input
                  id="public-ordinance-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search by title, document number, sponsor, or keyword..."
                  className="min-h-[44px] pl-9 pr-10"
                />
                {searchInput.length > 0 ? (
                  <button
                    type="button"
                    aria-label="Clear search query"
                    onClick={() => {
                      setSearchInput("");
                      updateFilterParam("search", "");
                    }}
                    className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <Button type="submit" size="lg" className="min-h-[44px] shrink-0">
                <Search className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Search Records
              </Button>
            </form>

            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Browse by document type</p>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={documentType === ""}
                  onClick={() => updateFilterParam("documentType", "")}
                  className={cn(
                    "min-h-[34px] rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    documentType === ""
                      ? "border-primary-subtle-border bg-primary-subtle font-semibold text-sidebar-accent-foreground"
                      : "border-border-subtle bg-card text-subtle-foreground hover:border-border hover:bg-accent hover:text-foreground"
                  )}
                >
                  All Records
                </button>
                {quickDocTypes.map((typeOption) => {
                  const isSelected = documentType === typeOption;
                  return (
                    <button
                      key={typeOption}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        updateFilterParam("documentType", isSelected ? "" : typeOption)
                      }
                      className={cn(
                        "min-h-[34px] rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        isSelected
                          ? "border-primary-subtle-border bg-primary-subtle font-semibold text-sidebar-accent-foreground"
                          : "border-border-subtle bg-card text-subtle-foreground hover:border-border hover:bg-accent hover:text-foreground"
                      )}
                    >
                      {typeOption}
                    </button>
                  );
                })}
              </div>
            </div>

            {totalPublishedCount !== null ? (
              <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border-subtle pt-4 text-xs text-muted-foreground">
                <div className="flex items-baseline gap-1.5">
                  <dt>Published records:</dt>
                  <dd className="font-mono text-sm font-semibold text-foreground tabular-nums">
                    {formatNumber(totalPublishedCount)}
                  </dd>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <dt>Document types:</dt>
                  <dd className="font-mono text-sm font-semibold text-foreground tabular-nums">
                    {formatNumber(quickDocTypes.length)}
                  </dd>
                </div>
                {yearRangeLabel ? (
                  <div className="flex items-baseline gap-1.5">
                    <dt>Archive years:</dt>
                    <dd className="font-mono text-sm font-semibold text-foreground tabular-nums">
                      {yearRangeLabel}
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : null}
          </div>

          <div className="lg:col-span-5">
            <RecordsOrbitCube
              records={orbitRecordsQuery.data?.data ?? []}
              isLoading={orbitRecordsQuery.isLoading}
              onSelectDocumentType={(nextType) => updateFilterParam("documentType", nextType)}
            />
          </div>
        </div>
      </section>

      <section aria-label="Filter and sort records" className="space-y-3">
        <div className="flex items-center justify-between gap-2 md:hidden">
          <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
            <SheetTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-[44px] flex-1 justify-center"
                />
              }
            >
              <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>
                Filters{activeFacetCount > 0 ? ` (${activeFacetCount})` : ""}
              </span>
            </SheetTrigger>
            <SheetContent side="right" className="w-[340px] max-w-[92vw]">
              <SheetHeader>
                <SheetTitle>Filter Records</SheetTitle>
                <SheetDescription>
                  Narrow public records by status, document type, sponsor, or year.
                </SheetDescription>
              </SheetHeader>
              <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
                <div className="space-y-1.5">
                  <Label htmlFor="mobile-filter-status">Status</Label>
                  <NativeSelect
                    id="mobile-filter-status"
                    value={status}
                    onChange={(event) => updateFilterParam("status", event.target.value)}
                  >
                    <option value="">All statuses</option>
                    {(facets?.statuses ?? []).map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mobile-filter-type">Document Type</Label>
                  <NativeSelect
                    id="mobile-filter-type"
                    value={documentType}
                    onChange={(event) =>
                      updateFilterParam("documentType", event.target.value)
                    }
                  >
                    <option value="">All document types</option>
                    {(facets?.documentTypes ?? []).map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mobile-filter-sponsor">Sponsor</Label>
                  <NativeSelect
                    id="mobile-filter-sponsor"
                    value={sponsor}
                    onChange={(event) => updateFilterParam("sponsor", event.target.value)}
                  >
                    <option value="">All sponsors</option>
                    {(facets?.sponsors ?? []).map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mobile-filter-year">Year Issued</Label>
                  <NativeSelect
                    id="mobile-filter-year"
                    value={year}
                    onChange={(event) => updateFilterParam("year", event.target.value)}
                  >
                    <option value="">All years</option>
                    {(facets?.years ?? []).map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="mt-auto flex flex-col gap-2 border-t border-border-subtle pt-4">
                  {hasAnyFilter ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        handleResetFilters();
                        setMobileFiltersOpen(false);
                      }}
                      className="min-h-[44px] w-full"
                    >
                      <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      Reset All Filters
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    className="min-h-[44px] w-full"
                  >
                    Apply Filters
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          <div className="w-[48%]">
            <label htmlFor="mobile-sort-select" className="sr-only">
              Sort records
            </label>
            <NativeSelect
              id="mobile-sort-select"
              value={sort}
              onChange={(event) => updateFilterParam("sort", event.target.value)}
            >
              {ORDINANCE_SORT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {SORT_LABELS[option]}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>

        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-5 gap-3 rounded-lg border border-border bg-card p-3.5 shadow-xs">
          <div className="space-y-1">
            <Label htmlFor="filter-status" className="text-xs text-muted-foreground">
              Status
            </Label>
            <NativeSelect
              id="filter-status"
              value={status}
              disabled={facetsQuery.isLoading}
              onChange={(event) => updateFilterParam("status", event.target.value)}
            >
              <option value="">All statuses</option>
              {(facets?.statuses ?? []).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="space-y-1">
            <Label htmlFor="filter-type" className="text-xs text-muted-foreground">
              Document Type
            </Label>
            <NativeSelect
              id="filter-type"
              value={documentType}
              disabled={facetsQuery.isLoading}
              onChange={(event) => updateFilterParam("documentType", event.target.value)}
            >
              <option value="">All document types</option>
              {(facets?.documentTypes ?? []).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="space-y-1">
            <Label htmlFor="filter-sponsor" className="text-xs text-muted-foreground">
              Sponsor
            </Label>
            <NativeSelect
              id="filter-sponsor"
              value={sponsor}
              disabled={facetsQuery.isLoading}
              onChange={(event) => updateFilterParam("sponsor", event.target.value)}
            >
              <option value="">All sponsors</option>
              {(facets?.sponsors ?? []).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="space-y-1">
            <Label htmlFor="filter-year" className="text-xs text-muted-foreground">
              Year Issued
            </Label>
            <NativeSelect
              id="filter-year"
              value={year}
              disabled={facetsQuery.isLoading}
              onChange={(event) => updateFilterParam("year", event.target.value)}
            >
              <option value="">All years</option>
              {(facets?.years ?? []).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="space-y-1 md:col-span-2 lg:col-span-1">
            <Label htmlFor="filter-sort" className="text-xs text-muted-foreground">
              Sort Order
            </Label>
            <NativeSelect
              id="filter-sort"
              value={sort}
              onChange={(event) => updateFilterParam("sort", event.target.value)}
            >
              {ORDINANCE_SORT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {SORT_LABELS[option]}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>

        {activeFilters.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {activeFilters.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1.5 rounded-md border border-primary-subtle-border bg-primary-subtle px-2.5 py-1 text-xs font-medium text-primary"
              >
                <span className="text-primary/80">{chip.label}:</span>
                <span className="max-w-[180px] truncate">{chip.value}</span>
                <button
                  type="button"
                  aria-label={`Remove ${chip.label.toLowerCase()} filter`}
                  onClick={() => {
                    if (chip.key === "search") {
                      setSearchInput("");
                    }
                    updateFilterParam(chip.key, "");
                  }}
                  className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-primary/15 cursor-pointer"
                >
                  <X className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                </button>
              </span>
            ))}

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-7 px-2 text-xs text-subtle-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              Clear all
            </Button>
          </div>
        ) : null}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
          {ordinancesQuery.isLoading ? (
            "Loading active legislative records..."
          ) : pagination ? (
            <>
              Showing{" "}
              <span className="font-semibold text-foreground">
                {formatNumber(ordinances.length)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground">
                {formatNumber(pagination.total)}
              </span>{" "}
              active {pagination.total === 1 ? "record" : "records"}
              {ordinancesQuery.isFetching ? (
                <span className="ml-2 text-xs text-primary">Updating...</span>
              ) : null}
            </>
          ) : null}
        </p>

        <div
          role="group"
          aria-label="Layout view mode"
          className="hidden sm:inline-flex items-center rounded-md border border-border bg-secondary p-0.5"
        >
          <button
            type="button"
            aria-pressed={viewMode === "grid"}
            onClick={() => setViewMode("grid")}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-sm px-2.5 text-xs font-medium transition-colors cursor-pointer",
              viewMode === "grid"
                ? "bg-card text-primary shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            Grid
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-sm px-2.5 text-xs font-medium transition-colors cursor-pointer",
              viewMode === "list"
                ? "bg-card text-primary shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <List className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            List
          </button>
        </div>
      </div>

      {ordinancesQuery.isError && errorMessage ? (
        <ErrorAlert
          title="Unable to load public records"
          message={errorMessage}
          onRetry={() => void ordinancesQuery.refetch()}
          isRetrying={ordinancesQuery.isRefetching}
        />
      ) : ordinancesQuery.isLoading ? (
        <OrdinanceDirectorySkeleton count={6} />
      ) : ordinances.length === 0 ? (
        hasAnyFilter ? (
          <EmptyState
            icon={FileSearch}
            title="No records match your filters"
            description="No active records matched your current search or filter criteria. Adjust or clear your filters to browse all published records."
            action={
              <Button type="button" onClick={handleResetFilters}>
                <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Reset All Filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Landmark}
            title="No published records available"
            description="Published records will appear here once added by municipal staff."
          />
        )
      ) : (
        <>
          <div
            className={cn(
              viewMode === "list"
                ? "flex flex-col gap-3"
                : "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
            )}
          >
            {ordinances.map((item) => (
              <OrdinanceCard
                key={item.id}
                item={item}
                viewMode={viewMode}
                onDownloadTriggered={handleDownloadRefresh}
              />
            ))}
          </div>

          {pagination ? (
            <PaginationBar
              page={pagination.page}
              limit={pagination.limit}
              total={pagination.total}
              totalPages={pagination.totalPages}
              onPageChange={handlePageChange}
              itemLabel="active records"
            />
          ) : null}
        </>
      )}
    </div>
  );
}
