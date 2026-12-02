import { Toaster as SonnerToaster, type ToasterProps } from "sonner";
import { useThemeStore } from "@/stores/theme.store";

export function Toaster(props: ToasterProps) {
  const theme = useThemeStore((state) => state.theme);

  return (
    <SonnerToaster
      theme={theme}
      position="bottom-right"
      closeButton
      duration={4500}
      toastOptions={{
        classNames: {
          toast:
            "rounded-lg border border-border bg-card text-foreground shadow-md font-sans text-sm",
          title: "font-medium text-foreground",
          description: "text-xs text-muted-foreground",
          actionButton:
            "rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground",
          cancelButton:
            "rounded-md bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground",
          closeButton:
            "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
          success: "border-success-border bg-card text-foreground",
          error: "border-destructive-border bg-card text-foreground",
          warning: "border-warning-border bg-card text-foreground",
          info: "border-info-border bg-card text-foreground"
        }
      }}
      {...props}
    />
  );
}
