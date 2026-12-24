import type { VariantProps } from "@codefast/tv";
import { tv } from "@codefast/tv";
import type { ComponentProps } from "react";

const field = tv({
  base: "w-full rounded-md border border-input bg-background px-3 disabled:opacity-50 aria-invalid:border-destructive",
  variants: { size: { sm: "h-8 text-sm", md: "h-10" } },
  defaultVariants: { size: "md" },
});

interface TextFieldProps extends Omit<ComponentProps<"input">, "size">, VariantProps<typeof field> {}

export function TextField({ className, size, ...props }: TextFieldProps) {
  return <input className={field({ className, size })} {...props} />;
}

export default function TextFieldDemo() {
  return (
    <div className="flex w-72 max-w-full flex-col gap-3">
      <TextField aria-label="City" defaultValue="Hanoi" size="sm" />
      <TextField aria-invalid aria-label="Email" defaultValue="lan@" type="email" />
      <TextField disabled aria-label="Plan" defaultValue="Team" />
    </div>
  );
}
