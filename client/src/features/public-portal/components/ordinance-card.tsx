import { Link } from "react-router";
import { Calendar, Download, Paperclip, User } from "lucide-react";
import type { PublicOrdinanceListItem } from "@repo/shared";
import { Button } from "@/components/ui/button";
import { DocumentTypeBadge } from "@/components/domain/document-type-badge";
import { StatusBadge } from "@/components/domain/status-badge";
import {
  buildPublicOrdinanceDownloadUrl,
  formatLegislativeDate,
  formatNumber
} from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface OrdinanceCardProps {
  item: PublicOrdinanceListItem;
  viewMode?: "grid" | "list";
  onDownloadTriggered?: () => void;
}

export function OrdinanceCard({
  item,
  viewMode = "grid",
  onDownloadTriggered
}: OrdinanceCardProps) {
  const docketLabel =
    item.number && item.number.trim().length > 0 ? item.number.trim() : "Unnumbered";
  const titleLabel =
    item.title && item.title.trim().length > 0 ? item.title.trim() : "Untitled Ordinance";
  const sponsorLabel =
    item.sponsor && item.sponsor.trim().length > 0
      ? item.sponsor.trim()
      : "Sponsor not listed";
  const dateLabel = formatLegislativeDate(item.dateIssued, "Date not specified");
  const downloadUrl = buildPublicOrdinanceDownloadUrl(item.id, false);

  const isList = viewMode === "list";

  return (
    <article
      className={cn(
        "rounded-lg border border-border bg-card shadow-xs transition-all duration-150 hover:border-primary-subtle-border hover:shadow-sm",
        isList
          ? "flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
          : "flex flex-col justify-between p-4 sm:p-5"
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-sm border border-border-subtle bg-secondary px-2 py-0.5 font-mono text-xs font-medium text-foreground">
            {docketLabel}
          </span>
          <DocumentTypeBadge documentType={item.documentType} />
          <StatusBadge status={item.status} />
        </div>

        <h2 className="mt-2.5 text-base font-semibold leading-snug tracking-tight text-foreground">
          <Link
            to={`/ordinances/${item.id}`}
            title={titleLabel}
            className="line-clamp-2 rounded-sm transition-colors hover:text-primary focus-visible:underline"
          >
            {titleLabel}
          </Link>
        </h2>

        <dl
          className={cn(
            "mt-3 text-xs text-muted-foreground",
            isList ? "flex flex-wrap items-center gap-x-5 gap-y-1.5" : "space-y-1.5"
          )}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <dt className="sr-only">Sponsor</dt>
            <User className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <dd className="truncate">{sponsorLabel}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt className="sr-only">Date Issued</dt>
            <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <dd className="font-mono text-xs">{dateLabel}</dd>
          </div>
        </dl>
      </div>

      <div
        className={cn(
          "flex items-center justify-between gap-3",
          isList
            ? "shrink-0 flex-row sm:flex-col sm:items-end border-t border-border-subtle pt-3 sm:border-t-0 sm:pt-0"
            : "mt-4 border-t border-border-subtle pt-3"
        )}
      >
        <div className="flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
          <span
            className="inline-flex items-center gap-1"
            title={`${formatNumber(item.downloadCount)} downloads`}
          >
            <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{formatNumber(item.downloadCount)}</span>
          </span>
          <span
            className="inline-flex items-center gap-1"
            title={`${formatNumber(item.reportsCount)} supporting reports`}
          >
            <Paperclip className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>
              {formatNumber(item.reportsCount)}{" "}
              {item.reportsCount === 1 ? "report" : "reports"}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="subtle"
            size="sm"
            render={<Link to={`/ordinances/${item.id}`} />}
            className="min-h-[44px] sm:min-h-[36px]"
          >
            View Details
          </Button>
          {item.hasFile ? (
            <a
              href={downloadUrl}
              download={item.fileName ?? undefined}
              onClick={onDownloadTriggered}
              aria-label={`Download primary file for ${docketLabel}`}
              title={`Download ${item.fileName ?? "primary document"}`}
              className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] items-center justify-center rounded-md border border-input bg-card text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
