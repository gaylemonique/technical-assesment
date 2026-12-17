import { Loader2 } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md";

// Hierarchy: primary is the one filled action on a screen (ballpoint blue with a
// hard lower edge); secondary is a white paper chip with a hairline; ghost is
// text that only shows a surface on hover.
// Each variant also has a pressed look that pairs with the squeeze in `pressable`.
const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-accent-ink shadow-[var(--shadow-accent)] hover:bg-accent-hover active:not-disabled:shadow-[var(--shadow-accent-press)] disabled:not-aria-busy:bg-ink-muted disabled:not-aria-busy:shadow-none",
  secondary:
    "border border-line-strong bg-surface text-ink shadow-[0_1px_0_0_var(--line-strong)] hover:border-ink-muted active:not-disabled:bg-surface-muted active:not-disabled:shadow-none",
  ghost: "text-ink-muted hover:bg-ink/[0.06] hover:text-ink active:not-disabled:bg-ink/[0.1]",
  danger: "bg-danger text-surface hover:opacity-90 active:not-disabled:opacity-80",
};

// Compact on desktop; phones keep the 44px touch height.
const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 px-2.5 text-sm",
  md: "h-11 gap-2 px-4.5 text-[0.9375rem] sm:h-10",
};

/** Class names for anything that should look like a button (e.g. a Next `Link`). */
export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}): string {
  return cn(
    "focus-ring pressable busy-sheen relative inline-flex shrink-0 items-center justify-center rounded-md font-semibold whitespace-nowrap",
    // A busy button is disabled too, but stays readable: it's working, not unavailable.
    "disabled:cursor-not-allowed disabled:not-aria-busy:opacity-55 aria-busy:cursor-progress aria-busy:opacity-90",
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner and disables the button while its action runs. */
  loading?: boolean;
};

export function Button({
  variant,
  size,
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonStyles({ variant, size, className })}
      {...props}
    >
      {loading && <Loader2 aria-hidden className="icon-enter size-4 animate-spin" />}
      {children}
    </button>
  );
}
