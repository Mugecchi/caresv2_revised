import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ErrorAlertProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  className?: string;
}

export function ErrorAlert({
  title = "Unable to complete request",
  message,
  onRetry,
  isRetrying = false,
  className
}: ErrorAlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col justify-between gap-3 rounded-lg border border-destructive-border bg-destructive-subtle p-4 text-destructive-text sm:flex-row sm:items-center",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="mt-0.5 h-[18px] w-[18px] shrink-0 text-destructive"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-destructive-text">{title}</p>
          <p className="text-sm text-destructive-text/90 leading-relaxed">{message}</p>
        </div>
      </div>

      {onRetry ? (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          isLoading={isRetrying}
          loadingText="Retrying..."
          className="shrink-0 self-start sm:self-center border-destructive-border bg-card text-destructive-text hover:bg-destructive-subtle"
        >
          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          Retry
        </Button>
      ) : null}
    </div>
  );
}
