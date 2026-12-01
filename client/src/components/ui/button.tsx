import { forwardRef, type ReactNode } from "react";
import { Button as BaseButton, type ButtonProps as BaseButtonProps } from "@base-ui/react/button";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants, type ButtonVariantProps } from "@/components/ui/button-variants";

export interface ButtonProps
  extends Omit<BaseButtonProps, "className" | "children">,
    ButtonVariantProps {
  className?: string;
  isLoading?: boolean;
  loadingText?: string;
  loadingLabel?: string;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLElement, ButtonProps>(function Button(
  {
    className,
    variant,
    size,
    isLoading = false,
    loadingText,
    loadingLabel,
    disabled,
    type = "button",
    children,
    render,
    nativeButton,
    ...props
  },
  ref
) {
  const isDisabled = Boolean(disabled || isLoading);
  const resolvedNativeButton = nativeButton ?? (render === undefined ? true : false);
  const resolvedLoadingCopy = loadingText ?? loadingLabel ?? children;

  return (
    <BaseButton
      ref={ref}
      type={resolvedNativeButton ? type : undefined}
      disabled={isDisabled}
      aria-busy={isLoading ? "true" : undefined}
      render={render}
      nativeButton={resolvedNativeButton}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{resolvedLoadingCopy}</span>
        </>
      ) : (
        children
      )}
    </BaseButton>
  );
});
