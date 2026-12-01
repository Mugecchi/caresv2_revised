import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { ErrorAlert } from "@/components/feedback/error-alert";
import { TableRowSkeleton } from "@/components/feedback/loading-skeletons";
import { cn } from "@/lib/utils";

export type DataTableAlign = "left" | "center" | "right";
export type DataTableSortDirection = "asc" | "desc";

export interface DataTableColumn<TData> {
  id: string;
  header: ReactNode;
  cell: (row: TData) => ReactNode;
  align?: DataTableAlign;
  sortable?: boolean;
  headerClassName?: string;
  cellClassName?: string;
}

const ALIGN_CLASSES: Record<DataTableAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right"
};

export interface DataTableProps<TData> {
  columns: ReadonlyArray<DataTableColumn<TData>>;
  data: ReadonlyArray<TData>;
  getRowKey: (row: TData) => string | number;
  isLoading?: boolean;
  skeletonRows?: number;
  isError?: boolean;
  errorTitle?: string;
  errorMessage?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  emptyState?: ReactNode;
  sortBy?: string;
  sortDirection?: DataTableSortDirection;
  onSortChange?: (columnId: string) => void;
  renderMobileCard?: (row: TData) => ReactNode;
  footer?: ReactNode;
  caption?: string;
  className?: string;
}

export function DataTable<TData>({
  columns,
  data,
  getRowKey,
  isLoading = false,
  skeletonRows = 8,
  isError = false,
  errorTitle,
  errorMessage = "Unable to load records right now. Please try again.",
  onRetry,
  isRetrying = false,
  emptyState,
  sortBy,
  sortDirection,
  onSortChange,
  renderMobileCard,
  footer,
  caption,
  className
}: DataTableProps<TData>) {
  if (isError) {
    return (
      <div className={className}>
        <ErrorAlert
          title={errorTitle}
          message={errorMessage}
          onRetry={onRetry}
          isRetrying={isRetrying}
        />
      </div>
    );
  }

  const isEmpty = !isLoading && data.length === 0;

  return (
    <Card className={cn("overflow-hidden", className)}>
      {renderMobileCard ? (
        <div className="divide-y divide-border-subtle md:hidden">
          {isLoading ? (
            <div className="space-y-3 p-4" aria-live="polite" aria-busy="true">
              <span className="sr-only">Loading table rows</span>
              {Array.from({ length: Math.min(skeletonRows, 5) }).map((_, index) => (
                <div
                  key={index}
                  className="h-24 animate-pulse rounded-md border border-border-subtle bg-slate-200/70"
                />
              ))}
            </div>
          ) : isEmpty ? (
            <div className="p-4">{emptyState}</div>
          ) : (
            data.map((row) => (
              <div key={getRowKey(row)} className="p-4">
                {renderMobileCard(row)}
              </div>
            ))
          )}
        </div>
      ) : null}

      <div className={renderMobileCard ? "hidden md:block" : "block"}>
        <Table>
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <TableHeader>
            <TableRow className="hover:bg-secondary">
              {columns.map((column) => {
                const align = column.align ?? "left";
                const isSorted = sortBy === column.id;
                const ariaSort = column.sortable
                  ? isSorted
                    ? sortDirection === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                  : undefined;

                return (
                  <TableHead
                    key={column.id}
                    aria-sort={ariaSort}
                    className={cn(ALIGN_CLASSES[align], column.headerClassName)}
                  >
                    {column.sortable && onSortChange ? (
                      <button
                        type="button"
                        onClick={() => onSortChange(column.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground cursor-pointer",
                          align === "right" ? "ml-auto flex-row-reverse" : ""
                        )}
                      >
                        <span>{column.header}</span>
                        {isSorted ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 opacity-60" strokeWidth={1.75} aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>

          <TableBody>
            {isLoading ? (
              <TableRowSkeleton columns={columns.length} rows={skeletonRows} />
            ) : isEmpty ? (
              <TableRow className="hover:bg-card">
                <TableCell colSpan={columns.length} className="p-0">
                  {emptyState}
                </TableCell>
              </TableRow>
            ) : (
              data.map((row) => (
                <TableRow key={getRowKey(row)}>
                  {columns.map((column) => {
                    const align = column.align ?? "left";
                    return (
                      <TableCell
                        key={column.id}
                        className={cn(ALIGN_CLASSES[align], column.cellClassName)}
                      >
                        {column.cell(row)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {footer ? <div className="px-4 pb-4 sm:px-5">{footer}</div> : null}
    </Card>
  );
}
