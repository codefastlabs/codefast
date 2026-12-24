import type { JSX } from "react";
import { Fragment } from "react";

import reference from "../presets.json" with { type: "json" };
import { ScrollRegion } from "./scroll-region";

const CODE = "font-mono text-[0.875em]";
// Below 768px each row is a card: a cell's heading sits in a column of its own beside the value.
const LABEL = "float-start -ms-[131px] w-[119px] pt-0.5 text-xs leading-4 text-muted-foreground md:hidden";
const CELL =
  "border-t border-border p-2 align-top max-md:flow-root max-md:border-t-0 max-md:py-0.5 max-md:ps-[131px] max-md:pe-0";

type Preset = (typeof reference.presets)[number];

/** A value as a tsconfig reads with its key: no quotes on an object's keys. */
function valueText(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((item: unknown) => valueText(item)).join(", ")}]`;
  }

  if (typeof value === "object" && value !== null) {
    return `{ ${Object.entries(value)
      .map(([key, item]) => `${key}: ${valueText(item)}`)
      .join(", ")} }`;
  }

  return JSON.stringify(value);
}

/** The options a project gets from a preset that `base.json` does not give it, or gives another value. */
function differences(preset: Preset): ReadonlyArray<string> {
  return preset.resolved
    .filter((option) => option.setIn !== "base.json")
    .map((option) => `${option.name}: ${valueText(option.value)}`);
}

function Options({ preset }: { readonly preset: Preset }): JSX.Element {
  const options = preset.name === "base" ? [] : differences(preset);

  if (options.length === 0) {
    return <>—</>;
  }

  return (
    <>
      {preset.overlays === undefined ? null : (
        <span className="mb-1 block">
          With <code className={CODE}>{preset.overlays}</code>:
        </span>
      )}
      <span className="max-md:flex max-md:flex-col max-md:items-start max-md:gap-1">
        {options.map((option, index) => (
          <Fragment key={option}>
            {index === 0 ? null : <span className="max-md:hidden">, </span>}
            <code className={`${CODE} whitespace-nowrap max-md:wrap-anywhere max-md:whitespace-normal`}>{option}</code>
          </Fragment>
        ))}
      </span>
    </>
  );
}

/**
 * Every file the package exports: what it extends, what it is for, and how what it resolves to differs from `base.json`.
 *
 * @since 0.12.1
 */
export default function PresetTable(): JSX.Element {
  return (
    <div className="flex flex-col gap-2">
      <ScrollRegion
        aria-label="Presets, scrolls sideways"
        as="section"
        className="overflow-x-auto rounded-lg border border-border"
      >
        <table className="w-full text-sm max-md:block">
          <caption className="sr-only">Presets, what each extends and how it differs from base</caption>
          <thead className="max-md:sr-only">
            <tr>
              {["Preset", "Extends", "Description", "Differs from base"].map((heading) => (
                <th className="p-2 text-start font-medium whitespace-nowrap" key={heading} scope="col">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="max-md:block">
            {reference.presets.map((preset) => (
              <tr
                className="hover:bg-muted/50 max-md:block max-md:border-t max-md:border-border max-md:px-3 max-md:py-2.5 max-md:first:border-t-0"
                key={preset.file}
              >
                <td
                  className={
                    "border-t border-border p-2 align-top max-md:block max-md:border-t-0 max-md:p-0 max-md:pb-1 max-md:font-medium"
                  }
                >
                  <code className={`${CODE} whitespace-nowrap`}>{preset.file}</code>
                </td>
                <td className={CELL}>
                  <span className={LABEL}>Extends</span>
                  {preset.extends === undefined && preset.overlays === undefined ? "—" : null}
                  {preset.extends === undefined ? null : <code className={CODE}>{preset.extends}</code>}
                  {preset.overlays === undefined ? null : (
                    <>
                      overlay on <code className={CODE}>{preset.overlays}</code>
                    </>
                  )}
                </td>
                <td className={CELL}>
                  <span className={LABEL}>Description</span>
                  {preset.description}
                </td>
                <td className={CELL}>
                  <span className={LABEL}>Differs from base</span>
                  <Options preset={preset} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollRegion>
      <p className="text-xs text-muted-foreground">Captured from the preset JSON by docs-capture</p>
    </div>
  );
}
