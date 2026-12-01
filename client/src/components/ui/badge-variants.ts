import { cva, type VariantProps } from "class-variance-authority";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium leading-tight",
  {
    variants: {
      variant: {
        default: "bg-primary-subtle text-primary border-primary-subtle-border",
        secondary: "bg-secondary text-secondary-foreground border-border",
        outline: "bg-card text-foreground border-border",
        success: "bg-success-subtle text-success-text border-success-border",
        warning: "bg-warning-subtle text-warning-text border-warning-border",
        destructive: "bg-destructive-subtle text-destructive-text border-destructive-border",
        info: "bg-info-subtle text-info-text border-info-border",
        brass: "bg-civic-brass-subtle text-civic-brass border-civic-brass-border",
        neutral: "bg-secondary text-subtle-foreground border-border"
      }
    },
    defaultVariants: {
      variant: "default"
    }
  }
);

export type BadgeVariantProps = VariantProps<typeof badgeVariants>;
