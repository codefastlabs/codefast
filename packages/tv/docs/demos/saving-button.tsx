// #region extend
import { tv } from "@codefast/tv";

import { button } from "./button";

export const saving = tv({
  variants: { saving: { true: "cursor-progress opacity-60" } },
});

export const savingButton = tv({
  extend: [button, saving],
  base: "rounded-full",
});
// #endregion

export default function SavingButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <button className={savingButton()} type="button">
        Save
      </button>
      <button aria-disabled className={savingButton({ saving: true })} type="button">
        Saving
      </button>
      <button aria-disabled className={savingButton({ saving: true, size: "sm", variant: "outline" })} type="button">
        Saving
      </button>
    </div>
  );
}
