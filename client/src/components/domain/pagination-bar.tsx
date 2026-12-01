import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@repo/shared";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";

type PageToken = number | "ellipsis-start" | "ellipsis-end";

function buildPageTokens(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const tokens: PageToken[] = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    tokens.push("ellipsis-start");
  }

  for (let page = windowStart; page <= windowEnd; page += 1) {
    tokens.push(page);
  }

  if (windowEnd < totalPages - 1) {
    tokens.push("ellipsis-end");
  }

  tokens.push(totalPages);
  return tokens;
}

interface PaginationBarBaseProps {
  onPageChange: (page: number) => void;
  itemLabel?: string;
  className?: string;
}

export type PaginationBarProps =
  | (PaginationBarBaseProps & {
      pagination: PaginationMeta;
      page?: never;
      limit?: never;
      total?: never;
      totalPages?: never;
    })
  | (PaginationBarBaseProps &
      PaginationMeta & {
        pagination?: never;
      });

export function PaginationBar(props: PaginationBarProps) {
  const { onPageChange, itemLabel = "results", className } = props;
  const meta: PaginationMeta = props.pagination
    ? props.pagination
    : {
        page: props.page,
        limit: props.limit,
        total: props.total,
        totalPages: props.totalPages
      };

  const { page, limit, total, totalPages } = meta;

  if (total === 0) {
    return null;
  }

  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);
  const tokens = buildPageTokens(page, totalPages);

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-3 border-t border-border-subtle pt-4 sm:flex-row",
        className
      )}
    >
      <p className="text-xs text-muted-foreground tabular-nums">
        Showing <span className="font-medium text-foreground">{formatNumber(startItem)}</span> to{" "}
        <span className="font-medium text-foreground">{formatNumber(endItem)}</span> of{" "}
        <span className="font-medium text-foreground">{formatNumber(total)}</span> {itemLabel}
      </p>

      {totalPages > 1 ? (
        <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="min-h-[44px] sm:min-h-[36px] px-2.5"
            aria-label="Go to previous page"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline">Previous</span>
          </Button>

          {tokens.map((token) => {
            if (typeof token !== "number") {
              return (
                <span
                  key={token}
                  aria-hidden="true"
                  className="inline-flex min-h-[36px] min-w-[28px] items-center justify-center text-xs text-muted-foreground select-none"
                >
                  ...
                </span>
              );
            }

            const isActive = token === page;

            return (
              <Button
                key={token}
                variant={isActive ? "default" : "outline"}
                size="sm"
                onClick={() => onPageChange(token)}
                aria-current={isActive ? "page" : undefined}
                aria-label={`Page ${token}`}
                className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] px-2 tabular-nums"
              >
                {token}
              </Button>
            );
          })}

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="min-h-[44px] sm:min-h-[36px] px-2.5"
            aria-label="Go to next page"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </nav>
      ) : null}
    </div>
  );
}
