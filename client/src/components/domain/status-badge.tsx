import {
  Archive,
  CheckCircle2,
  CircleDot,
  Clock,
  Info,
  XCircle,
  type LucideIcon
} from "lucide-react";
import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "destructive" | "info" | "neutral";

const STATUS_TONE_CLASSES: Record<StatusTone, string> = {
  success: "bg-success-subtle text-success-text border-success-border",
  warning: "bg-warning-subtle text-warning-text border-warning-border",
  destructive: "bg-destructive-subtle text-destructive-text border-destructive-border",
  info: "bg-info-subtle text-info-text border-info-border",
  neutral: "bg-secondary text-subtle-foreground border-border"
};

const STATUS_TONE_ICONS: Record<StatusTone, LucideIcon> = {
  success: CheckCircle2,
  warning: Clock,
  destructive: XCircle,
  info: Info,
  neutral: CircleDot
};

const SUCCESS_STATUSES = new Set([
  "enacted",
  "approved",
  "active",
  "effective",
  "passed",
  "implemented",
  "published"
]);

const WARNING_STATUSES = new Set([
  "amended",
  "pending",
  "draft",
  "for review",
  "proposed",
  "under review",
  "in progress",
  "on hold"
]);

const DESTRUCTIVE_STATUSES = new Set([
  "repealed",
  "revoked",
  "deleted",
  "trashed",
  "in trash",
  "void",
  "vetoed",
  "rejected",
  "cancelled",
  "canceled"
]);

const ARCHIVED_STATUSES = new Set(["archived", "inactive", "superseded", "expired"]);

function resolveToneAndIcon(
  rawStatus: string | null | undefined,
  explicitTone?: StatusTone
): { tone: StatusTone; Icon: LucideIcon } {
  if (explicitTone) {
    return { tone: explicitTone, Icon: STATUS_TONE_ICONS[explicitTone] };
  }

  const normalized = (rawStatus ?? "").trim().toLowerCase();

  if (SUCCESS_STATUSES.has(normalized)) {
    return { tone: "success", Icon: CheckCircle2 };
  }
  if (WARNING_STATUSES.has(normalized)) {
    return { tone: "warning", Icon: Clock };
  }
  if (DESTRUCTIVE_STATUSES.has(normalized)) {
    return { tone: "destructive", Icon: XCircle };
  }
  if (ARCHIVED_STATUSES.has(normalized)) {
    return { tone: "neutral", Icon: Archive };
  }

  return { tone: "neutral", Icon: CircleDot };
}

export interface StatusBadgeProps {
  status: string | null | undefined;
  fallback?: string;
  tone?: StatusTone;
  className?: string;
}

export function StatusBadge({
  status,
  fallback = "Unspecified",
  tone,
  className
}: StatusBadgeProps) {
  const label = status && status.trim().length > 0 ? status.trim() : fallback;
  const { tone: resolvedTone, Icon } = resolveToneAndIcon(label, tone);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium leading-4",
        STATUS_TONE_CLASSES[resolvedTone],
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
