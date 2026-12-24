import { tv } from "@codefast/tv";

export const pager = tv({
  slots: { base: "flex gap-1", page: "", previous: "", next: "" },
  compoundSlots: [
    { slots: ["page", "previous", "next"], className: "size-9 rounded-md" },
    { slots: ["previous", "next"], compact: true, className: "hidden" },
  ],
  variants: { compact: { true: { base: "gap-0" } } },
});
