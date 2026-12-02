import { forwardRef, type ReactNode, type SelectHTMLAttributes } from "react";
import { Select as BaseSelect } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export const Select = BaseSelect.Root;
export const SelectGroup = BaseSelect.Group;
export const SelectValue = BaseSelect.Value;

export interface SelectTriggerProps
  extends Omit<BaseSelect.Trigger.Props, "className" | "children"> {
  className?: string;
  children?: ReactNode;
}

export const SelectTrigger = forwardRef<HTMLButtonElement, SelectTriggerProps>(
  function SelectTrigger({ className, children, ...props }, ref) {
    return (
      <BaseSelect.Trigger
        ref={ref}
        className={cn(
          "inline-flex h-10 min-h-[44px] sm:min-h-[40px] w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground transition-colors duration-150 cursor-pointer",
          "hover:border-foreground/50",
          "focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25",
          "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-75",
          "data-[placeholder]:text-muted-foreground",
          className
        )}
        {...props}
      >
        <span className="truncate">{children}</span>
        <BaseSelect.Icon className="shrink-0 text-muted-foreground">
          <ChevronDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
    );
  }
);

export interface SelectContentProps
  extends Omit<BaseSelect.Popup.Props, "className" | "children"> {
  className?: string;
  sideOffset?: number;
  align?: "start" | "center" | "end";
  children?: ReactNode;
}

export function SelectContent({
  className,
  sideOffset = 6,
  align = "start",
  children,
  ...props
}: SelectContentProps) {
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner sideOffset={sideOffset} align={align} className="z-50 outline-none">
        <BaseSelect.Popup
          className={cn(
            "min-w-[var(--anchor-width)] max-h-72 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none",
            className
          )}
          {...props}
        >
          <BaseSelect.List>{children}</BaseSelect.List>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

export interface SelectItemProps
  extends Omit<BaseSelect.Item.Props, "className" | "children"> {
  className?: string;
  children?: ReactNode;
}

export const SelectItem = forwardRef<HTMLDivElement, SelectItemProps>(function SelectItem(
  { className, children, ...props },
  ref
) {
  return (
    <BaseSelect.Item
      ref={ref}
      className={cn(
        "relative flex min-h-[38px] sm:min-h-[34px] w-full cursor-pointer select-none items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm text-foreground outline-none transition-colors duration-100",
        "data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground",
        "data-[selected]:bg-primary-subtle data-[selected]:text-primary data-[selected]:font-medium",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className
      )}
      {...props}
    >
      <BaseSelect.ItemText className="truncate">{children}</BaseSelect.ItemText>
      <BaseSelect.ItemIndicator className="shrink-0 text-primary">
        <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  );
});

export interface SelectLabelProps
  extends Omit<BaseSelect.GroupLabel.Props, "className"> {
  className?: string;
}

export function SelectLabel({ className, ...props }: SelectLabelProps) {
  return (
    <BaseSelect.GroupLabel
      className={cn("px-2.5 py-1.5 text-xs font-semibold text-muted-foreground", className)}
      {...props}
    />
  );
}

export interface SelectSeparatorProps
  extends Omit<BaseSelect.Separator.Props, "className"> {
  className?: string;
}

export function SelectSeparator({ className, ...props }: SelectSeparatorProps) {
  return (
    <BaseSelect.Separator
      className={cn("my-1 h-px bg-border-subtle", className)}
      {...props}
    />
  );
}

export interface NativeSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  selectClassName?: string;
}

/**
 * Accessible styled native `<select>` for mobile-first filter controls and React Hook Form inputs.
 * Width and layout utility classes passed via `className` size the outer wrapper so the chevron
 * stays properly anchored inside the right edge of the control.
 */
export const NativeSelect = forwardRef<HTMLSelectElement, NativeSelectProps>(
  function NativeSelect({ className, selectClassName, children, ...props }, ref) {
    return (
      <div className={cn("relative w-full", className)}>
        <select
          ref={ref}
          className={cn(
            "flex h-10 min-h-[44px] sm:min-h-[40px] w-full appearance-none rounded-md border border-input bg-card py-2 pl-3 pr-9 text-sm text-foreground transition-colors duration-150 cursor-pointer",
            "hover:border-foreground/50",
            "focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25",
            "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-75",
            "aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:border-destructive aria-[invalid=true]:focus-visible:ring-destructive/25",
            selectClassName
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </div>
    );
  }
);
