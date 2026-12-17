import { tv } from "@codefast/tv";

export const card = tv({
  slots: {
    base: "rounded-xl border bg-card",
    header: "flex flex-col gap-1.5 p-6",
    title: "text-lg font-semibold",
    body: "p-6 pt-0 text-sm",
  },
  variants: {
    size: {
      sm: { header: "p-4", title: "text-base", body: "p-4 pt-0" },
      md: {},
    },
    elevated: { true: { base: "border-transparent shadow-md" } },
  },
  defaultVariants: { size: "md" },
});
