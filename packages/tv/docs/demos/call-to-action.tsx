// #region extend
import { tv } from "@codefast/tv";

import { button } from "./button";

export const callToAction = tv({
  extend: button,
  base: "rounded-full shadow-md",
  variants: {
    size: { xl: "h-14 px-10 text-lg" },
    wide: { true: "w-full" },
  },
  defaultVariants: { size: "lg" },
});
// #endregion

export default function CallToActionDemo() {
  return (
    <div className="flex w-96 max-w-full flex-col items-center gap-4">
      <button className={button()} type="button">
        Start a project
      </button>
      <button className={callToAction()} type="button">
        Start a project
      </button>
      <button className={callToAction({ size: "xl", variant: "outline", wide: true })} type="button">
        Start a project
      </button>
    </div>
  );
}
