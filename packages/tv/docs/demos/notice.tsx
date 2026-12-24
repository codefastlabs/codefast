// #region component
import type { VariantProps } from "@codefast/tv";
import { tv } from "@codefast/tv";
import type { ComponentProps } from "react";

const notice = tv({
  slots: {
    base: "flex flex-col gap-1 rounded-lg border p-4",
    title: "font-medium",
    body: "text-sm",
  },
  variants: {
    tone: {
      info: { body: "text-muted-foreground" },
      danger: { base: "border-destructive", title: "text-destructive" },
    },
  },
  defaultVariants: { tone: "info" },
});

interface NoticeProps extends ComponentProps<"div">, VariantProps<typeof notice> {
  readonly title: string;
}

export function Notice({ children, className, title, tone, ...props }: NoticeProps) {
  const slots = notice({ tone });

  return (
    <div className={slots.base({ className })} {...props}>
      <div className={slots.title()}>{title}</div>
      <div className={slots.body()}>{children}</div>
    </div>
  );
}
// #endregion

export default function NoticeDemo() {
  return (
    <div className="flex w-96 max-w-full flex-col gap-4">
      <Notice title="Your trial ends on Friday">Add a card to keep your projects.</Notice>
      <Notice title="The payment failed" tone="danger">
        Your bank declined the card ending in 4242.
      </Notice>
    </div>
  );
}
