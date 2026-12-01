import { Separator as BaseSeparator, type SeparatorProps as BaseSeparatorProps } from "@base-ui/react/separator";
import { cn } from "@/lib/utils";

export interface SeparatorProps extends Omit<BaseSeparatorProps, "className"> {
  className?: string;
}

export function Separator({
  orientation = "horizontal",
  className,
  ...props
}: SeparatorProps) {
  return (
    <BaseSeparator
      orientation={orientation}
      className={cn(
        "shrink-0 bg-border-subtle",
        orientation === "horizontal" ? "h-px w-full" : "h-full w-px",
        className
      )}
      {...props}
    />
  );
}
