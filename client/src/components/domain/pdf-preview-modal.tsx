import { Download, ExternalLink, FileText, Image as ImageIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { getPreviewKind } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface PdfPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  fileName: string;
  previewUrl: string | null;
  downloadUrl: string | null;
  onDownloadClick?: () => void;
}

export function PdfPreviewModal({
  open,
  onOpenChange,
  title,
  fileName,
  previewUrl,
  downloadUrl,
  onDownloadClick
}: PdfPreviewModalProps) {
  const previewKind = getPreviewKind(fileName);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex h-[88dvh] max-h-[88dvh] w-[95vw] max-w-5xl flex-col overflow-hidden p-0 sm:max-w-5xl"
      >
        <DialogHeader className="flex flex-col gap-3 border-b border-border bg-card px-4 py-3.5 pr-14 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-secondary text-primary"
              aria-hidden="true"
            >
              {previewKind === "image" ? (
                <ImageIcon className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <FileText className="h-4 w-4" strokeWidth={1.75} />
              )}
            </span>
            <div className="min-w-0">
              <DialogTitle className="truncate font-mono text-sm font-medium text-foreground">
                {title ?? fileName}
              </DialogTitle>
              {title && title !== fileName ? (
                <p className="truncate font-mono text-xs text-muted-foreground">{fileName}</p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {previewUrl ? (
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Open in New Tab</span>
              </a>
            ) : null}

            {downloadUrl ? (
              <a
                href={downloadUrl}
                onClick={onDownloadClick}
                className={cn(buttonVariants({ variant: "default", size: "sm" }))}
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Download</span>
              </a>
            ) : (
              <Button variant="default" size="sm" disabled>
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Download</span>
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-100">
          {previewUrl && previewKind === "image" ? (
            <img
              src={previewUrl}
              alt={`Preview of ${fileName}`}
              className="max-h-full max-w-full object-contain p-4"
            />
          ) : previewUrl && previewKind === "pdf" ? (
            <iframe
              src={previewUrl}
              title={`Preview of ${fileName}`}
              className="h-full w-full border-0 bg-slate-100"
            />
          ) : (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-foreground">
                Inline preview is not available for this file format.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Use the Download button above to view this document on your device.
              </p>
            </div>
          )}
        </div>

        <div className="border-t border-border-subtle bg-secondary/70 px-4 py-2 text-xs text-muted-foreground sm:px-5">
          If the preview does not display in your browser, use Download to view the file locally.
        </div>
      </DialogContent>
    </Dialog>
  );
}
