import type { ReactNode } from "react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { cn } from "@/lib/utils";

export const Tabs = BaseTabs.Root;

type TabsListVariant = "segmented" | "underline";

const TABS_LIST_CLASSES: Record<TabsListVariant, string> = {
  segmented:
    "inline-flex flex-wrap items-center gap-1 rounded-lg bg-secondary p-1 border border-border-subtle",
  underline:
    "inline-flex items-center gap-4 border-b border-border w-full overflow-x-auto"
};

export interface TabsListProps
  extends Omit<BaseTabs.List.Props, "className" | "children"> {
  variant?: TabsListVariant;
  className?: string;
  children?: ReactNode;
}

export function TabsList({
  variant = "segmented",
  className,
  children,
  ...props
}: TabsListProps) {
  return (
    <BaseTabs.List
      className={cn(TABS_LIST_CLASSES[variant], className)}
      {...props}
    >
      {children}
    </BaseTabs.List>
  );
}

const TABS_TRIGGER_CLASSES: Record<TabsListVariant, string> = {
  segmented:
    "inline-flex min-h-[36px] items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium text-subtle-foreground transition-colors duration-150 cursor-pointer hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[active]:bg-card data-[active]:text-primary data-[active]:font-semibold data-[active]:shadow-xs data-[active]:border data-[active]:border-border border border-transparent",
  underline:
    "inline-flex min-h-[42px] items-center justify-center gap-2 border-b-2 border-transparent px-1 pb-2.5 pt-1 text-sm font-medium text-subtle-foreground transition-colors duration-150 cursor-pointer hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[active]:border-primary data-[active]:text-primary data-[active]:font-semibold whitespace-nowrap"
};

export interface TabsTriggerProps
  extends Omit<BaseTabs.Tab.Props, "className" | "children"> {
  variant?: TabsListVariant;
  className?: string;
  children?: ReactNode;
}

export function TabsTrigger({
  variant = "segmented",
  className,
  children,
  ...props
}: TabsTriggerProps) {
  return (
    <BaseTabs.Tab
      className={cn(TABS_TRIGGER_CLASSES[variant], className)}
      {...props}
    >
      {children}
    </BaseTabs.Tab>
  );
}

export interface TabsContentProps
  extends Omit<BaseTabs.Panel.Props, "className" | "children"> {
  className?: string;
  children?: ReactNode;
}

export function TabsContent({
  className,
  children,
  ...props
}: TabsContentProps) {
  return (
    <BaseTabs.Panel className={cn("mt-4 outline-none", className)} {...props}>
      {children}
    </BaseTabs.Panel>
  );
}
