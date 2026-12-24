import { tv } from "@codefast/tv";

import { button } from "./button";

export const squareButton = tv({
  extend: button,
  variants: { square: { true: "" } },
  compoundVariants: [{ square: true, className: "size-10 px-0" }],
});
