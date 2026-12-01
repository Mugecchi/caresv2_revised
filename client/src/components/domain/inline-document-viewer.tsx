import { Download, ExternalLink, FileText, Image as ImageIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button-variants";
import { getPreviewKind } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface InlineDocumentTab {
  id: string;
  label: string;
  fileName: string;
  previewUrl: string;
  downloadUrl?: string | null;
  isPrimary?: boolean;
}

export interface InlineDocumentViewerProps {
  title?: string;
  fileName: string;
  previewUrl: string;
  downloadUrl?: string | null;
  onDownloadClick?: () => void;
  tabs?: InlineDocumentTab[];
  activeTabId?: string;
  onTabSelect?: (tabId: string) => void;
  heightClassName?: string;
  className?: string;
}

function withPdfViewerParams(url: string): string {
  if (url.startsWith("blob:") || url.includes("#")) {
    return url;
  }
  return `${url}#toolbar=1&navpanes=0&view=FitH`;
}

/**
 * Seamless embedded PDF and image reader that lives directly inside the page layout
 * without requiring modal clicks.
 */
export function InlineDocumentViewer({
  title,
  fileName,
  previewUrl,
  downloadUrl,
  onDownloadClick,
  tabs,
  activeTabId,
  onTabSelect,
  heightClassName = "h-[74vh] min-h-[520px] max-h-[880px]",
  className
}: InlineDocumentViewerProps) {
  const previewKind = getPreviewKind(fileName);
  const iframeSrc = previewKind === "pdf" ? withPdfViewerParams(previewUrl) : previewUrl;

  return (
    <section
      aria-label={title ? `Document viewer: ${title}` : `Document viewer: ${fileName}`}
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-card shadow-xs",
        className
      )}
    >
      <div className="flex flex-col gap-3 border-b border-border-subtle bg-secondary/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-primary-subtle-border bg-primary-subtle text-sidebar-accent-foreground"
            aria-hidden="true"
          >
            {previewKind === "image" ? (
              <ImageIcon className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <FileText className="h-4 w-4" strokeWidth={1.75} />
            )}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-foreground">
              {title ?? fileName}
            </h2>
            {title && title !== fileName ? (
              <p className="truncate font-mono text-xs text-muted-foreground">{fileName}</p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Open in New Tab</span>
          </a>

          {downloadUrl ? (
            <a
              href={downloadUrl}
              download={fileName}
              onClick={onDownloadClick}
              className={cn(buttonVariants({ variant: "default", size: "sm" }))}
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Download</span>
            </a>
          ) : null}
        </div>
      </div>

      {tabs && tabs.length > 1 && onTabSelect ? (
        <div
          role="tablist"
          aria-label="Attached documents"
          className="flex items-center gap-1.5 overflow-x-auto border-b border-border-subtle bg-card px-4 py-2"
        >
          {tabs.map((tab) => {
            const isActive = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabSelect(tab.id)}
                className={cn(
                  "inline-flex max-w-[240px] shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  isActive
                    ? "border-primary-subtle-border bg-primary-subtle text-sidebar-accent-foreground"
                    : "border-transparent bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <div
        className={cn(
          "flex w-full items-center justify-center bg-slate-100/80",
          previewKind ? heightClassName : "py-12 px-6"
        )}
      >
        {previewKind === "pdf" ? (
          <iframe
            key={iframeSrc}
            src={iframeSrc}
            title={`Inline document preview: ${fileName}`}
            className="h-full w-full border-0 bg-slate-100"
          />
        ) : previewKind === "image" ? (
          <div className="flex h-full w-full items-center justify-center overflow-auto p-4">
            <img
              src={previewUrl}
              alt={`Document preview: ${fileName}`}
              className="max-h-full max-w-full rounded-md border border-border-subtle bg-card object-contain shadow-xs"
            />
          </div>
        ) : (
          <div className="max-w-md space-y-2 text-center">
            <p className="text-sm font-medium text-foreground">
              Inline browser viewing is only available for PDF and image files.
            </p>
            <p className="text-xs text-muted-foreground">
              Use the Download button above to open <span className="font-mono">{fileName}</span> on your device.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
