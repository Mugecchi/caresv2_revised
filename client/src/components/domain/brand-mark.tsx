import { Landmark } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BrandMarkProps {
  subtitle?: string;
  compact?: boolean;
  className?: string;
}

export function BrandMark({
  subtitle,
  compact = false,
  className
}: BrandMarkProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-xs"
        aria-hidden="true"
      >
        <Landmark className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </span>
      {!compact ? (
        <span className="flex items-center gap-2.5 min-w-0">
          <span className="text-base font-bold tracking-tight text-foreground">
            CARES
          </span>
          {subtitle ? (
            <>
              <span
                className="hidden h-4 w-px bg-border sm:inline-block"
                aria-hidden="true"
              />
              <span className="hidden truncate text-xs font-medium text-muted-foreground sm:inline">
                {subtitle}
              </span>
            </>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
