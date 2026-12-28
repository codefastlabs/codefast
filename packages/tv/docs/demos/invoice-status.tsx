import type { VariantProps } from "@codefast/tv";
import { tv } from "@codefast/tv";
import type { ComponentProps } from "react";

const pill = tv({
  base: "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
  variants: {
    tone: {
      neutral: "bg-muted text-foreground",
      success: "bg-success text-success-foreground",
      danger: "bg-destructive text-background",
    },
  },
});

type PillVariants = VariantProps<typeof pill>;

interface PillProps extends ComponentProps<"span">, Required<Pick<PillVariants, "tone">> {}

export function Pill({ className, tone, ...props }: PillProps) {
  return <span className={pill({ className, tone })} {...props} />;
}

type InvoiceStatus = "draft" | "overdue" | "paid";

const TONES: Record<InvoiceStatus, PillProps["tone"]> = { draft: "neutral", overdue: "danger", paid: "success" };

const INVOICES: ReadonlyArray<{ readonly id: string; readonly status: InvoiceStatus }> = [
  { id: "INV-204", status: "paid" },
  { id: "INV-205", status: "overdue" },
  { id: "INV-206", status: "draft" },
];

export default function InvoiceStatusDemo() {
  return (
    <ul className="m-0 flex w-72 max-w-full list-none flex-col gap-3 p-0">
      {INVOICES.map(({ id, status }) => (
        <li className="flex items-center justify-between text-sm" key={id}>
          {id}
          <Pill tone={TONES[status]}>{status}</Pill>
        </li>
      ))}
    </ul>
  );
}
