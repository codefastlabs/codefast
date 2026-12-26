import type { VariantProps } from "#lib/utils";
import { tv } from "#lib/utils";

// ── Variant: Alert ───────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
const alertVariants = tv({
  base: "group/alert relative grid w-full gap-0.5 rounded-lg border px-2.5 py-2 text-start text-sm has-[>[data-slot=alert-action]]:grid-cols-[minmax(0,1fr)_auto] has-[>[data-slot=alert-action]]:gap-x-2 has-[>[data-slot=alert-action]]:pe-2 has-[>[data-slot=alert-action]]:wrap-anywhere has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 has-[>svg]:has-[>[data-slot=alert-action]]:grid-cols-[auto_minmax(0,1fr)_auto] *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4 has-[>[data-slot=alert-action]]:[&>:not(svg,[data-slot=alert-action])]:-col-end-2",
  defaultVariants: {
    variant: "default",
  },
  variants: {
    variant: {
      default: "bg-card text-card-foreground",
      destructive: "bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90 *:[svg]:text-current",
    },
  },
});

/**
 * @since 0.3.16-canary.0
 */
type AlertVariants = VariantProps<typeof alertVariants>;

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { alertVariants };
export type { AlertVariants };
