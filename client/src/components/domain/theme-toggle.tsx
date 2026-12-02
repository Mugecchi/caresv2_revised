import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useThemeStore } from "@/stores/theme.store";
import { cn } from "@/lib/utils";

export interface ThemeToggleProps {
  showLabel?: boolean;
  className?: string;
}

export function ThemeToggle({ showLabel = false, className }: ThemeToggleProps) {
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const isDark = theme === "dark";

  return (
    <Button
      type="button"
      variant="outline"
      size={showLabel ? "sm" : "icon"}
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        showLabel ? "h-9 px-3" : "h-9 w-9 min-h-[40px] min-w-[40px] sm:min-h-[36px] sm:min-w-[36px]",
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-subtle-foreground" strokeWidth={1.75} aria-hidden="true" />
      )}
      {showLabel ? <span>{isDark ? "Light Mode" : "Dark Mode"}</span> : null}
    </Button>
  );
}
