// #region wrapper
import type { ButtonProps } from "@codefast/ui/button";
import { Button } from "@codefast/ui/button";
import type { VariantProps } from "@codefast/ui/lib/utils";
import { tv } from "@codefast/ui/lib/utils";

const actionButtonVariants = tv({
  base: "rounded-full px-5",
  defaultVariants: { tone: "neutral" },
  variants: {
    tone: {
      neutral: "",
      success: "bg-success text-success-foreground hover:bg-success/90",
    },
  },
});

interface ActionButtonProps extends ButtonProps, VariantProps<typeof actionButtonVariants> {}

export function ActionButton({ className, tone, ...props }: ActionButtonProps) {
  return <Button className={actionButtonVariants({ className, tone })} {...props} />;
}
// #endregion

export default function RestyleWrapper() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <ActionButton>Save draft</ActionButton>
      <ActionButton tone="success">Publish</ActionButton>
      <ActionButton disabled tone="success">
        Published
      </ActionButton>
    </div>
  );
}
