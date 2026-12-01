import {
  Briefcase,
  FileCheck2,
  FileSignature,
  FileText,
  Landmark,
  Mail,
  ScrollText,
  type LucideIcon
} from "lucide-react";
import { cn } from "@/lib/utils";

type DocTypeCategory =
  | "ordinance"
  | "executive_order"
  | "memo"
  | "resolution"
  | "endorsement"
  | "contract_of_service"
  | "office_order"
  | "other";

const DOC_TYPE_CLASSES: Record<DocTypeCategory, string> = {
  ordinance: "bg-primary-subtle text-sidebar-accent-foreground border-primary-subtle-border",
  executive_order: "bg-civic-brass-subtle text-civic-brass border-civic-brass-border",
  memo: "bg-info-subtle text-info-text border-info-border",
  resolution: "bg-info-subtle text-info-text border-info-border",
  endorsement: "bg-success-subtle text-success-text border-success-border",
  contract_of_service: "bg-warning-subtle text-warning-text border-warning-border",
  office_order: "bg-secondary text-subtle-foreground border-border",
  other: "bg-secondary text-subtle-foreground border-border"
};

const DOC_TYPE_ICONS: Record<DocTypeCategory, LucideIcon> = {
  ordinance: ScrollText,
  executive_order: Landmark,
  memo: Mail,
  resolution: FileText,
  endorsement: FileCheck2,
  contract_of_service: FileSignature,
  office_order: Briefcase,
  other: FileText
};

function resolveDocTypeCategory(rawType: string): DocTypeCategory {
  const normalized = rawType.trim().toLowerCase();
  if (normalized.includes("ordinance")) {
    return "ordinance";
  }
  if (normalized.includes("executive")) {
    return "executive_order";
  }
  if (normalized === "memo" || normalized.includes("memorandum")) {
    return "memo";
  }
  if (normalized.includes("resolution")) {
    return "resolution";
  }
  if (normalized.includes("endorsement")) {
    return "endorsement";
  }
  if (normalized.includes("contract")) {
    return "contract_of_service";
  }
  if (normalized.includes("office order")) {
    return "office_order";
  }
  return "other";
}

export interface DocumentTypeBadgeProps {
  documentType: string | null | undefined;
  fallback?: string | null;
  className?: string;
}

export function DocumentTypeBadge({
  documentType,
  fallback = null,
  className
}: DocumentTypeBadgeProps) {
  const label =
    documentType && documentType.trim().length > 0
      ? documentType.trim()
      : fallback;

  if (!label) {
    return null;
  }

  const category = resolveDocTypeCategory(label);
  const Icon = DOC_TYPE_ICONS[category];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium leading-4",
        DOC_TYPE_CLASSES[category],
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
