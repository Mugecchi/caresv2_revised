import { ShieldCheck, User, AlertCircle } from "lucide-react";
import type { CanonicalRole } from "@repo/shared";
import { cn } from "@/lib/utils";

type RoleDisplayKey = CanonicalRole | "unconfigured";

const ROLE_CLASSES: Record<RoleDisplayKey, string> = {
  admin: "bg-primary-subtle text-primary border-primary-subtle-border",
  staff: "bg-secondary text-subtle-foreground border-border",
  unconfigured: "bg-warning-subtle text-warning-text border-warning-border"
};

export interface RoleBadgeProps {
  role: CanonicalRole | null | undefined;
  className?: string;
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  const key: RoleDisplayKey = role ?? "unconfigured";
  const label = key === "admin" ? "Admin" : key === "staff" ? "Staff" : "Unconfigured";
  const Icon = key === "admin" ? ShieldCheck : key === "staff" ? User : AlertCircle;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium leading-4",
        ROLE_CLASSES[key],
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
