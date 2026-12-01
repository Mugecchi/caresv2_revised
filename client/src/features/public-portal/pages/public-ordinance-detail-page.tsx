import { useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Download,
  FileText,
  FileX2,
  Link2,
  Paperclip,
  User
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { DocumentTypeBadge } from "@/components/domain/document-type-badge";
import {
  InlineDocumentViewer,
  type InlineDocumentTab
} from "@/components/domain/inline-document-viewer";
import { StatusBadge } from "@/components/domain/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorAlert } from "@/components/feedback/error-alert";
import { OrdinanceDetailSkeleton } from "@/components/feedback/loading-skeletons";
import { usePublicOrdinanceDetail } from "@/features/public-portal/hooks/use-public-portal";
import { isApiClientError } from "@/lib/api-client";
import {
  buildPublicOrdinanceDownloadUrl,
  buildPublicReportDownloadUrl,
  formatLegislativeDate,
  formatNumber,
  isInlinePreviewableFile
} from "@/lib/formatters";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

export function PublicOrdinanceDetailPage() {
  const { id: rawId } = useParams();
  const queryClient = useQueryClient();
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const parsedId = rawId ? Number.parseInt(rawId, 10) : Number.NaN;
  const ordinanceId =
    Number.isInteger(parsedId) && parsedId > 0 && String(parsedId) === rawId?.trim()
      ? parsedId
      : null;

  const detailQuery = usePublicOrdinanceDetail(ordinanceId);

  function scheduleDownloadCountRefresh() {
    if (ordinanceId === null) {
      return;
    }
    window.setTimeout(() => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.publicOrdinances.detail(ordinanceId)
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.publicOrdinances.lists()
      });
    }, 900);
  }

  if (ordinanceId === null) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <EmptyState
          icon={FileX2}
          title="Ordinance not found"
          description="The requested ordinance identifier is invalid or no longer publicly available."
          action={
            <Button render={<Link to="/" />}>
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Back to Ordinances Directory
            </Button>
          }
        />
      </div>
    );
  }

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto max-w-6xl">
        <OrdinanceDetailSkeleton />
      </div>
    );
  }

  if (detailQuery.isError) {
    const isNotFound =
      isApiClientError(detailQuery.error) && detailQuery.error.status === 404;

    if (isNotFound) {
      return (
        <div className="mx-auto max-w-2xl py-8">
          <EmptyState
            icon={FileX2}
            title="Ordinance not found"
            description="This legislative record does not exist or is no longer publicly available."
            action={
              <Button render={<Link to="/" />}>
                <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Back to Ordinances Directory
              </Button>
            }
          />
        </div>
      );
    }

    const message = isApiClientError(detailQuery.error)
      ? detailQuery.error.message
      : "Unable to load this ordinance record right now. Please try again.";

    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Button variant="ghost" size="sm" render={<Link to="/" />}>
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Back to Ordinances Directory
        </Button>
        <ErrorAlert
          title="Unable to load ordinance details"
          message={message}
          onRetry={() => void detailQuery.refetch()}
          isRetrying={detailQuery.isRefetching}
        />
      </div>
    );
  }

  const record = detailQuery.data;
  if (!record) {
    return null;
  }

  const docketLabel =
    record.number && record.number.trim().length > 0
      ? record.number.trim()
      : "Unnumbered";
  const titleLabel =
    record.title && record.title.trim().length > 0
      ? record.title.trim()
      : "Untitled Ordinance";
  const sponsorLabel =
    record.sponsor && record.sponsor.trim().length > 0
      ? record.sponsor.trim()
      : "Sponsor not listed";
  const primaryFileName = record.fileName ?? `${docketLabel}.pdf`;
  const primaryDownloadUrl = buildPublicOrdinanceDownloadUrl(record.id, false);
  const primaryPreviewUrl = buildPublicOrdinanceDownloadUrl(record.id, true);

  // Build seamless inline viewer tabs (Primary Document + all attached supporting reports)
  const viewerTabs: InlineDocumentTab[] = [];
  if (record.hasFile) {
    viewerTabs.push({
      id: "primary",
      label: `Primary Document`,
      fileName: primaryFileName,
      previewUrl: primaryPreviewUrl,
      downloadUrl: primaryDownloadUrl,
      isPrimary: true
    });
  }
  for (const report of record.documentationReports) {
    if (!report.hasFile) continue;
    const reportTitle =
      report.relatedDocuments && report.relatedDocuments.trim().length > 0
        ? report.relatedDocuments.trim()
        : `Supporting Report #${report.id}`;
    viewerTabs.push({
      id: `report-${report.id}`,
      label: reportTitle,
      fileName: report.fileName ?? `report-${report.id}`,
      previewUrl: buildPublicReportDownloadUrl(report.id, true),
      downloadUrl: buildPublicReportDownloadUrl(report.id, false),
      isPrimary: false
    });
  }

  const activeTab =
    viewerTabs.find((tab) => tab.id === selectedDocId) ?? viewerTabs[0] ?? null;

  function selectDocumentInline(tabId: string): void {
    setSelectedDocId(tabId);
    viewerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const officialDocumentCard = (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Official Document</CardTitle>
        <CardDescription>
          Verified primary file attached to this legislative record.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {record.hasFile ? (
          <>
            <div className="flex items-center gap-2.5 rounded-md border border-border-subtle bg-secondary/70 px-3 py-2.5">
              <FileText
                className="h-4 w-4 shrink-0 text-primary"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="truncate font-mono text-xs font-medium text-foreground">
                {primaryFileName}
              </span>
            </div>

            <a
              href={primaryDownloadUrl}
              download={primaryFileName}
              onClick={scheduleDownloadCountRefresh}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary-hover active:bg-primary-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Download Document
            </a>
          </>
        ) : (
          <p className="rounded-md border border-border-subtle bg-secondary/50 p-3 text-xs leading-relaxed text-muted-foreground">
            No primary document file is attached to this record.
          </p>
        )}

        <div className="flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-muted-foreground">
          <span>Recorded downloads</span>
          <span className="font-mono font-semibold text-foreground tabular-nums">
            {formatNumber(record.downloadCount)}
          </span>
        </div>
      </CardContent>
    </Card>
  );

  const metadataCard = (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Legislative Metadata</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="divide-y divide-border-subtle text-sm">
          <div className="flex flex-col gap-0.5 py-2.5 first:pt-0">
            <dt className="text-xs font-medium text-muted-foreground">Docket Number</dt>
            <dd className="font-mono text-sm font-medium text-foreground">{docketLabel}</dd>
          </div>
          <div className="flex flex-col gap-0.5 py-2.5">
            <dt className="text-xs font-medium text-muted-foreground">Sponsor</dt>
            <dd className="flex items-center gap-1.5 text-foreground">
              <User
                className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{sponsorLabel}</span>
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 py-2.5">
            <dt className="text-xs font-medium text-muted-foreground">Date Issued</dt>
            <dd className="flex items-center gap-1.5 font-mono text-xs text-foreground">
              <Calendar
                className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{formatLegislativeDate(record.dateIssued, "Not specified")}</span>
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 py-2.5">
            <dt className="text-xs font-medium text-muted-foreground">Date of Effectivity</dt>
            <dd className="font-mono text-xs text-foreground">
              {formatLegislativeDate(record.dateEffectivity, "Not specified")}
            </dd>
          </div>
          <div className="flex flex-col gap-1 py-2.5">
            <dt className="text-xs font-medium text-muted-foreground">Document Type</dt>
            <dd>
              {record.documentType ? (
                <DocumentTypeBadge documentType={record.documentType} />
              ) : (
                <span className="text-xs text-muted-foreground">Not specified</span>
              )}
            </dd>
          </div>
          <div className="flex flex-col gap-1 py-2.5 last:pb-0">
            <dt className="text-xs font-medium text-muted-foreground">Record Status</dt>
            <dd>
              <StatusBadge status={record.status} />
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm">
        <Link
          to="/"
          className="inline-flex items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          Ordinances Directory
        </Link>
        <ChevronRight
          className="h-3.5 w-3.5 text-muted-foreground"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <span aria-current="page" className="truncate font-mono font-medium text-foreground">
          {docketLabel}
        </span>
      </nav>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-sm border border-border-subtle bg-secondary px-2.5 py-0.5 font-mono text-xs font-semibold text-foreground">
            {docketLabel}
          </span>
          <DocumentTypeBadge documentType={record.documentType} />
          <StatusBadge status={record.status} />
        </div>
        <h1 className="text-[1.375rem] font-bold leading-snug tracking-tight text-foreground sm:text-2xl">
          {titleLabel}
        </h1>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <div className="lg:hidden">{officialDocumentCard}</div>

          {activeTab ? (
            <div ref={viewerRef} className="scroll-mt-24">
              <InlineDocumentViewer
                title={activeTab.isPrimary ? titleLabel : activeTab.label}
                fileName={activeTab.fileName}
                previewUrl={activeTab.previewUrl}
                downloadUrl={activeTab.downloadUrl}
                onDownloadClick={activeTab.isPrimary ? scheduleDownloadCountRefresh : undefined}
                tabs={viewerTabs}
                activeTabId={activeTab.id}
                onTabSelect={setSelectedDocId}
              />
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Legislative Details</CardTitle>
            </CardHeader>
            <CardContent>
              {record.details && record.details.trim().length > 0 ? (
                <div className="max-w-[72ch] whitespace-pre-line text-[0.9375rem] leading-relaxed text-subtle-foreground">
                  {record.details}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No summary or legislative details recorded for this ordinance.
                </p>
              )}
            </CardContent>
          </Card>

          {record.resolvedRelatedOrdinances.length > 0 ||
          (record.relatedOrdinances && record.relatedOrdinances.trim().length > 0) ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Link2 className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  Related Ordinances
                </CardTitle>
                <CardDescription>
                  Cross-referenced legislative measures linked to this record.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {record.resolvedRelatedOrdinances.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {record.resolvedRelatedOrdinances.map((related) => (
                      <Link
                        key={related.id}
                        to={`/ordinances/${related.id}`}
                        className="inline-flex min-h-[40px] max-w-full items-center gap-2 rounded-md border border-primary-subtle-border bg-primary-subtle px-3 py-1.5 text-xs font-medium text-sidebar-accent-foreground transition-colors hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <span className="shrink-0 font-mono font-semibold">
                          {related.number || `#${related.id}`}
                        </span>
                        {related.title ? (
                          <span className="truncate opacity-90">{related.title}</span>
                        ) : null}
                      </Link>
                    ))}
                  </div>
                ) : null}

                {record.relatedOrdinances && record.relatedOrdinances.trim().length > 0 ? (
                  <p className="whitespace-pre-line text-sm text-subtle-foreground">
                    {record.relatedOrdinances}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Paperclip className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
                <span>
                  Supporting Documentation (
                  <span className="tabular-nums">{record.documentationReports.length}</span>)
                </span>
              </CardTitle>
              <CardDescription>
                Click any attachment to display it in the document viewer above, or download a copy.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {record.documentationReports.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No supporting documentation reports are attached to this ordinance.
                </p>
              ) : (
                <ul className="divide-y divide-border-subtle">
                  {record.documentationReports.map((report) => {
                    const reportTitle =
                      report.relatedDocuments && report.relatedDocuments.trim().length > 0
                        ? report.relatedDocuments.trim()
                        : `Supporting Report #${report.id}`;
                    const reportFileName = report.fileName ?? `report-${report.id}`;
                    const reportDownloadUrl = buildPublicReportDownloadUrl(report.id, false);
                    const tabId = `report-${report.id}`;
                    const isViewing = activeTab?.id === tabId;
                    const canInline =
                      report.hasFile && isInlinePreviewableFile(report.fileName);

                    return (
                      <li
                        key={report.id}
                        className={cn(
                          "flex flex-col gap-3 rounded-lg px-2 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between",
                          isViewing ? "bg-primary-subtle/50" : ""
                        )}
                      >
                        <button
                          type="button"
                          disabled={!canInline}
                          onClick={() => selectDocumentInline(tabId)}
                          className={cn(
                            "min-w-0 flex-1 space-y-1 text-left",
                            canInline ? "cursor-pointer hover:text-primary" : "cursor-default"
                          )}
                        >
                          <p className="text-sm font-medium text-foreground">
                            {reportTitle}
                            {isViewing ? (
                              <span className="ml-2 rounded bg-primary-subtle px-1.5 py-0.5 text-[11px] font-semibold text-sidebar-accent-foreground">
                                Viewing
                              </span>
                            ) : null}
                          </p>
                          <p className="truncate font-mono text-xs text-muted-foreground">
                            {report.hasFile ? reportFileName : "No file attached"}
                          </p>
                        </button>

                        {report.hasFile ? (
                          <a
                            href={reportDownloadUrl}
                            download={reportFileName}
                            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-[36px]"
                          >
                            <Download
                              className="h-3.5 w-3.5"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            Download
                          </a>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          <div className="lg:hidden">{metadataCard}</div>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-[84px] space-y-6">
            {officialDocumentCard}
            {metadataCard}
          </div>
        </aside>
      </div>
    </div>
  );
}
