import { cn } from "@codefast/ui/lib/utils";
import type { ComponentProps, JSX } from "react";

/**
 * Props for {@link BrandMark}.
 *
 * @since 0.0.1
 */
export type BrandMarkProps = ComponentProps<"svg">;

/**
 * The four-square Codefast mark; its lead square takes the brand color in each color scheme.
 *
 * @since 0.0.1
 */
export function BrandMark({ className, ...props }: BrandMarkProps): JSX.Element {
  return (
    <svg
      aria-hidden
      className={cn(
        "size-4 [--mark-ink:oklch(20.5%_0_none)] [--mark-lead:oklch(58.8%_0.158_241.966)] dark:[--mark-ink:oklch(1_0_0)] dark:[--mark-lead:oklch(74.6%_0.16_232.661)]",
        className,
      )}
      viewBox="0 0 64 64"
      {...props}
    >
      <rect fill="var(--mark-lead)" height="24" rx="6" width="24" x="4" y="4" />
      <rect fill="var(--mark-ink)" fillOpacity="0.4" height="24" rx="6" width="24" x="36" y="4" />
      <rect fill="var(--mark-ink)" fillOpacity="0.4" height="24" rx="6" width="24" x="4" y="36" />
      <rect fill="var(--mark-ink)" fillOpacity="0.15" height="24" rx="6" width="24" x="36" y="36" />
    </svg>
  );
}
