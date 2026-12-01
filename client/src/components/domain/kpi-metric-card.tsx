import type { LucideIcon } from "lucide-react";
import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";

type KpiTone = "primary" | "info" | "success" | "warning" | "neutral";

const KPI_ICON_TONE_CLASSES: Record<KpiTone, string> = {
  primary: "bg-primary-subtle text-primary border-primary-subtle-border",
  info: "bg-info-subtle text-info-text border-info-border",
  success: "bg-success-subtle text-success-text border-success-border",
  warning: "bg-warning-subtle text-warning-text border-warning-border",
  neutral: "bg-secondary text-subtle-foreground border-border"
};

export interface KpiMetricCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  footnote?: string;
  tone?: KpiTone;
  accent?: KpiTone;
  compact?: boolean;
  className?: string;
}

export function KpiMetricCard({
  label,
  value,
  icon: Icon,
  footnote,
  tone,
  accent,
  compact = false,
  className
}: KpiMetricCardProps) {
  const resolvedTone = tone ?? accent ?? "primary";
  const formattedValue = typeof value === "number" ? formatNumber(value) : value;

  return (
    <article
      className={cn(
        "rounded-lg border border-border bg-card shadow-xs",
        compact ? "p-3.5 sm:p-4" : "p-4 sm:p-5",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground leading-snug">{label}</p>
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-md border",
            KPI_ICON_TONE_CLASSES[resolvedTone]
          )}
          aria-hidden="true"
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </span>
      </div>

      <p
        className={cn(
          "mt-2 font-bold tracking-tight text-foreground tabular-nums leading-tight",
          compact ? "text-xl sm:text-2xl" : "text-2xl sm:text-[30px]"
        )}
      >
        {formattedValue}
      </p>

      {footnote ? (
        <p className="mt-1.5 text-xs text-muted-foreground leading-snug">{footnote}</p>
      ) : null}
    </article>
  );
}
