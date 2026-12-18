/**
 * Card renders whose sub-components set their own variant on their slot, as a title sized apart from its card does:
 * the one slot call that resolves its variants again rather than reading the card's.
 */

import type { SlotCall } from "#workload";

/**
 * The card renders one timed iteration makes.
 *
 * @since 0.11.2
 */
export const calls: ReadonlyArray<SlotCall> = [
  { props: {}, slotProps: { title: { size: "lg" } } },
  { props: { variant: "destructive" }, slotProps: { badge: { variant: "default" } } },
  { props: { size: "lg", variant: "success" }, slotProps: { title: { size: "sm" }, description: { size: "sm" } } },
  { props: { size: "sm" } },
  { props: { size: "sm", variant: "destructive" }, slotProps: { title: { size: "xl" } } },
  { props: { elevation: "lg", rounded: "xl", size: "xs", variant: "warning" }, slotProps: { badge: { size: "md" } } },
  { props: { animation: "scale", size: "xl", variant: "info" }, slotProps: { content: { size: "md" } } },
  { props: { rounded: "3xl", variant: "gradient" } },
  { props: { size: "sm", variant: "glass" }, slotProps: { footer: { size: "lg" }, title: { variant: "info" } } },
  { props: { variant: "success" }, slotProps: { title: { size: "xs" } } },
  { props: { size: "lg", variant: "warning" }, slotProps: { base: { elevation: "none" } } },
  { props: { size: "md", variant: "info" }, slotProps: { title: { size: "lg" }, badge: { variant: "success" } } },
];
