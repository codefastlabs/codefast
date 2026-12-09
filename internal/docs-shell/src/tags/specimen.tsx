import { DirectionProvider } from "@codefast/ui/direction";
import { cn } from "@codefast/ui/lib/utils";
import type { TagProps } from "@internal/docs-content/vocabulary";
import type { CSSProperties, JSX } from "react";
import { use, useId, useState } from "react";

import type { Palette } from "#package-ids";
import { demoModule } from "#page-loader";
import { ownPackageFacts, siteEntry } from "#site-config";
import { useSite } from "#site-context";

/**
 * Props for {@link Specimen}.
 */
export type SpecimenProps = TagProps<"Specimen">;

/**
 * The palette a specimen opens in: the one this shell's own stylesheet uses, when the package ships it.
 */
const DEFAULT_PALETTE = "sky";

const DIRECTIONS = ["ltr", "rtl"] as const;

type Direction = (typeof DIRECTIONS)[number];

interface RadioOption {
  readonly id: string;
  readonly label: string;
}

/**
 * One radio group drawn as a row of chips: native radios, so arrow keys, the single tab stop and right-to-left order
 * come from the browser.
 */
function RadioRow({
  className,
  label,
  onChange,
  options,
  renderOption,
  value,
}: {
  readonly className?: string | undefined;
  readonly label: string;
  readonly onChange: (id: string) => void;
  readonly options: ReadonlyArray<RadioOption>;
  readonly renderOption: (option: RadioOption, checked: boolean) => JSX.Element;
  readonly value: string;
}): JSX.Element {
  const name = useId();

  return (
    <fieldset className={cn("m-0 min-w-0 border-0 p-0", className)}>
      <legend className="sr-only">{label}</legend>
      {options.map((option) => {
        const checked = option.id === value;

        return (
          <label
            className="cursor-pointer rounded-md has-focus-visible:outline-2 has-focus-visible:outline-ring"
            key={option.id}
          >
            <input
              aria-label={option.label}
              checked={checked}
              className="sr-only"
              name={name}
              type="radio"
              value={option.id}
              onChange={() => {
                onChange(option.id);
              }}
            />
            {renderOption(option, checked)}
          </label>
        );
      })}
    </fieldset>
  );
}

/**
 * The custom properties that re-color the specimen: each hue token in light and dark, which the classes below pick by
 * the page's color scheme.
 */
function paletteStyle(palette: Palette): CSSProperties {
  return {
    "--specimen-primary": palette.light.primary,
    "--specimen-primary-dark": palette.dark.primary,
    "--specimen-primary-foreground": palette.light.primaryForeground,
    "--specimen-primary-foreground-dark": palette.dark.primaryForeground,
    "--specimen-ring": palette.light.ring,
    "--specimen-ring-dark": palette.dark.ring,
  } as CSSProperties;
}

function Swatch({ checked, palette }: { readonly checked: boolean; readonly palette: Palette }): JSX.Element {
  return (
    <span
      aria-hidden
      className={cn(
        "block size-[18px] rounded-full bg-(--specimen-primary) dark:bg-(--specimen-primary-dark)",
        checked
          ? "shadow-[0_0_0_2px_var(--muted),0_0_0_4px_var(--foreground)]"
          : "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)]",
      )}
      style={paletteStyle(palette)}
    />
  );
}

function Demo({ name }: { readonly name: string }): JSX.Element {
  const { default: Component } = use(demoModule(name));

  return <Component />;
}

/**
 * A demo in a card with every palette the package ships and a reading-direction switch, so a reader sees the real
 * components in each theme and in right-to-left; the caption names the package version and the palette count, both
 * read at build.
 *
 * @remarks
 * A palette re-colors only the tokens that carry its hue (`--primary`, `--primary-foreground`, `--ring`), read from
 * each theme's `:root` and `.dark` blocks, so the rest of the page keeps the site's theme.
 */
export function Specimen({ name }: SpecimenProps): JSX.Element {
  const { config } = useSite();
  const headingId = useId();
  const palettes = ownPackageFacts(config.id)?.palettes ?? [];
  const [paletteId, setPaletteId] = useState(
    () => (palettes.find((palette) => palette.id === DEFAULT_PALETTE) ?? palettes[0])?.id ?? "",
  );
  const [direction, setDirection] = useState<Direction>("ltr");
  const palette = palettes.find((candidate) => candidate.id === paletteId);
  const entry = siteEntry(config.id);

  return (
    <section
      aria-labelledby={headingId}
      className="not-prose flex flex-col overflow-hidden rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <h2 className="text-sm font-medium" id={headingId}>
          Components, in <span className="font-mono">{paletteId}</span>
        </h2>
        <RadioRow
          className="inline-flex rounded-lg bg-muted p-0.5"
          label="Reading direction"
          options={DIRECTIONS.map((id) => ({ id, label: id.toUpperCase() }))}
          renderOption={(option, checked) => (
            <span
              className={cn(
                "inline-flex h-7 items-center rounded-md px-2.5 text-xs font-medium max-md:h-11",
                checked ? "bg-background text-foreground shadow-xs" : "text-muted-foreground",
              )}
            >
              {option.label}
            </span>
          )}
          value={direction}
          onChange={(id) => {
            setDirection(id === "rtl" ? "rtl" : "ltr");
          }}
        />
      </div>
      {palettes.length === 0 ? null : (
        <div className="overflow-x-auto px-3 pb-3">
          <RadioRow
            className="grid w-max grid-cols-[repeat(11,28px)] gap-0.5 max-md:auto-rows-[44px] max-md:grid-cols-[repeat(6,44px)]"
            label="Palette"
            options={palettes.map((candidate) => ({ id: candidate.id, label: candidate.id }))}
            renderOption={(option, checked) => {
              const swatch = palettes.find((candidate) => candidate.id === option.id);

              return (
                <span className="inline-flex size-7 items-center justify-center max-md:size-11">
                  {swatch === undefined ? null : <Swatch checked={checked} palette={swatch} />}
                </span>
              );
            }}
            value={paletteId}
            onChange={setPaletteId}
          />
        </div>
      )}
      <div
        className={cn(
          palette !== undefined &&
            "[--primary-foreground:var(--specimen-primary-foreground)] [--primary:var(--specimen-primary)] [--ring:var(--specimen-ring)] dark:[--primary-foreground:var(--specimen-primary-foreground-dark)] dark:[--primary:var(--specimen-primary-dark)] dark:[--ring:var(--specimen-ring-dark)]",
        )}
        data-specimen={name}
        dir={direction}
        style={palette === undefined ? undefined : paletteStyle(palette)}
      >
        <DirectionProvider dir={direction}>
          <Demo name={name} />
        </DirectionProvider>
      </div>
      <p className="border-t border-border px-4 py-2 text-xs font-medium text-muted-foreground">
        Specimen renders {entry.packageName} {entry.version}
        {palettes.length === 0 ? null : ` with its ${String(palettes.length)} palettes`}
      </p>
    </section>
  );
}
