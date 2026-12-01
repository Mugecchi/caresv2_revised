import type { HTMLAttributes, ReactNode } from "react";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Sheet = BaseDialog.Root;
export const SheetTrigger = BaseDialog.Trigger;
export const SheetClose = BaseDialog.Close;

type SheetSide = "left" | "right";

const SHEET_SIDE_CLASSES: Record<SheetSide, string> = {
  left: "left-0 top-0 bottom-0 border-r border-border data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full",
  right: "right-0 top-0 bottom-0 border-l border-border data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full"
};

export interface SheetContentProps
  extends Omit<BaseDialog.Popup.Props, "className" | "children"> {
  side?: SheetSide;
  className?: string;
  showCloseButton?: boolean;
  children?: ReactNode;
}

export function SheetContent({
  side = "right",
  className,
  showCloseButton = true,
  children,
  ...props
}: SheetContentProps) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop className="fixed inset-0 z-50 bg-slate-900/45 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
      <BaseDialog.Viewport className="fixed inset-0 z-50">
        <BaseDialog.Popup
          className={cn(
            "fixed z-50 flex h-full w-[300px] max-w-[85vw] flex-col bg-card text-card-foreground shadow-lg outline-none transition-transform duration-200",
            SHEET_SIDE_CLASSES[side],
            className
          )}
          {...props}
        >
          {showCloseButton ? (
            <BaseDialog.Close
              aria-label="Close panel"
              className="absolute right-3 top-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </BaseDialog.Close>
          ) : null}
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  );
}

export function SheetHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col gap-1 border-b border-border-subtle px-5 py-4 pr-14", className)}
      {...props}
    />
  );
}

export interface SheetTitleProps
  extends Omit<BaseDialog.Title.Props, "className"> {
  className?: string;
}

export function SheetTitle({ className, ...props }: SheetTitleProps) {
  return (
    <BaseDialog.Title
      className={cn("text-base font-semibold text-foreground", className)}
      {...props}
    />
  );
}

export interface SheetDescriptionProps
  extends Omit<BaseDialog.Description.Props, "className"> {
  className?: string;
}

export function SheetDescription({
  className,
  ...props
}: SheetDescriptionProps) {
  return (
    <BaseDialog.Description
      className={cn("text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}
