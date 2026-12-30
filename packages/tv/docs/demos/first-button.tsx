// #region buttons
import { button } from "./button";

export function Buttons() {
  return (
    <>
      <button className={button()} type="button">
        Publish
      </button>
      <button className={button({ size: "sm", variant: "outline" })} type="button">
        Preview
      </button>
    </>
  );
}
// #endregion

export default function FirstButton() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Buttons />
    </div>
  );
}
