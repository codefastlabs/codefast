// #region component
import type { VariantProps } from "@codefast/tv";
import type { ComponentProps } from "react";

import { button } from "./button";

interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof button> {}

export function Button({ className, size, variant, ...props }: ButtonProps) {
  return <button className={button({ className, size, variant })} type="button" {...props} />;
}
// #endregion

export default function ReactButton() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button>Publish</Button>
      <Button size="sm" variant="outline">
        Preview
      </Button>
      <Button className="rounded-full px-8">Publish</Button>
    </div>
  );
}
