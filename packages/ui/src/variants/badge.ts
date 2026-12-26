import type { VariantProps } from "#lib/utils";
import { tv } from "#lib/utils";

// ── Variant: Badge ───────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
const badgeVariants = tv({
  base: "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid has-data-[icon=inline-end]:pe-1.5 has-data-[icon=inline-start]:ps-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 *:data-[slot=spinner]:size-3! dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!",
  defaultVariants: {
    variant: "default",
  },
  variants: {
    variant: {
      default: "bg-primary text-primary-foreground [a]:hover:bg-primary-hover",
      destructive:
        "bg-destructive/10 text-destructive focus-visible:outline-destructive dark:bg-destructive/20 [a]:hover:bg-destructive/15 dark:[a]:hover:bg-destructive/25",
      ghost: "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
      link: "text-primary underline-offset-4 hover:underline",
      outline: "border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
      secondary: "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
    },
  },
});

/**
 * @since 0.3.16-canary.0
 */
type BadgeVariants = VariantProps<typeof badgeVariants>;

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { badgeVariants };
export type { BadgeVariants };
