import { tv } from "@codefast/tv";

export const badge = tv({
  base: "inline-flex items-center rounded-full px-2.5 text-xs font-medium",
  variants: {
    tone: {
      neutral: "bg-muted text-foreground",
      danger: "bg-destructive text-background",
    },
    outline: { true: "border bg-transparent" },
  },
  compoundVariants: [{ tone: "danger", outline: true, className: "border-destructive text-destructive" }],
  defaultVariants: { tone: "neutral" },
});
