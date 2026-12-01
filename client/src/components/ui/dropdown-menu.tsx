import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { Menu as BaseMenu } from "@base-ui/react/menu";
import { cn } from "@/lib/utils";

export const DropdownMenu = BaseMenu.Root;
export const DropdownMenuTrigger = BaseMenu.Trigger;
export const DropdownMenuGroup = BaseMenu.Group;

export interface DropdownMenuContentProps
  extends Omit<BaseMenu.Popup.Props, "className" | "children"> {
  className?: string;
  align?: "start" | "center" | "end";
  sideOffset?: number;
  children?: ReactNode;
}

export function DropdownMenuContent({
  className,
  align = "end",
  sideOffset = 6,
  children,
  ...props
}: DropdownMenuContentProps) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner align={align} sideOffset={sideOffset} className="z-50 outline-none">
        <BaseMenu.Popup
          className={cn(
            "min-w-[188px] overflow-hidden rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none transition-opacity duration-150",
            "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0",
            className
          )}
          {...props}
        >
          {children}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

export interface DropdownMenuItemProps
  extends Omit<BaseMenu.Item.Props, "className" | "children"> {
  className?: string;
  destructive?: boolean;
  children?: ReactNode;
}

export const DropdownMenuItem = forwardRef<HTMLElement, DropdownMenuItemProps>(
  function DropdownMenuItem({ className, destructive = false, children, ...props }, ref) {
    return (
      <BaseMenu.Item
        ref={ref}
        className={cn(
          "relative flex min-h-[44px] sm:min-h-[36px] w-full cursor-pointer select-none items-center gap-2 rounded-md px-2.5 py-1.5 text-sm outline-none transition-colors duration-100",
          destructive
            ? "text-destructive-text data-[highlighted]:bg-destructive-subtle"
            : "text-foreground data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground",
          "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
          className
        )}
        {...props}
      >
        {children}
      </BaseMenu.Item>
    );
  }
);

export function DropdownMenuLabel({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("px-2.5 py-1.5 text-xs font-semibold text-muted-foreground", className)}
      {...props}
    />
  );
}

export interface DropdownMenuSeparatorProps
  extends Omit<BaseMenu.Separator.Props, "className"> {
  className?: string;
}

export function DropdownMenuSeparator({
  className,
  ...props
}: DropdownMenuSeparatorProps) {
  return (
    <BaseMenu.Separator
      className={cn("my-1 h-px bg-border-subtle", className)}
      {...props}
    />
  );
}
