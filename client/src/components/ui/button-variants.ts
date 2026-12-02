import { cva, type VariantProps } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors duration-150 select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover active:bg-primary-active",
        secondary:
          "bg-secondary text-secondary-foreground border border-border-subtle hover:bg-accent hover:text-accent-foreground active:bg-accent/80",
        outline:
          "bg-card border border-input text-foreground hover:bg-accent hover:text-accent-foreground hover:border-foreground/40 active:bg-accent/80",
        ghost:
          "text-foreground hover:bg-accent hover:text-accent-foreground active:bg-accent/80",
        destructive:
          "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive-hover active:bg-red-900 focus-visible:outline-destructive",
        subtle:
          "bg-primary-subtle text-primary border border-primary-subtle-border hover:bg-primary-subtle/80",
        link: "text-primary underline-offset-4 hover:underline p-0 h-auto min-h-0"
      },
      size: {
        sm: "h-9 sm:h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-11 px-5 text-sm",
        icon: "h-10 w-10 min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] p-0",
        "icon-sm": "h-8 w-8 p-0"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "md"
    }
  }
);

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;
