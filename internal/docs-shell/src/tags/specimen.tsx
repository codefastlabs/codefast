import { DirectionProvider } from "@codefast/ui/direction";
import { cn } from "@codefast/ui/lib/utils";
import type { TagProps } from "@internal/docs-content/vocabulary";
import type { CSSProperties, JSX } from "react";
import { use, useEffect, useId, useState } from "react";
import { apiIndex } from "virtual:docs-api/index";

import { componentCount } from "#component-catalog";
import { countWord, defaultPalette } from "#package-facts";
import type { Palette } from "#package-ids";
import { demoModule } from "#page-loader";
import { pickPalette, usePickedPalette } from "#palette-store";
import { ownPackageFacts, siteEntry } from "#site-config";
import { useSite } from "#site-context";

/**
 * Props for {@link Specimen}.
 *
 * @since 0.0.1
 */
export type SpecimenProps = TagProps<"Specimen">;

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
  style,
  value,
}: {
  readonly className?: string | undefined;
  readonly label: string;
  readonly onChange: (id: string) => void;
  readonly options: ReadonlyArray<RadioOption>;
  readonly renderOption: (option: RadioOption, checked: boolean) => JSX.Element;
  readonly style?: CSSProperties | undefined;
  readonly value: string;
}): JSX.Element {
  const name = useId();

  return (
    <fieldset className={cn("m-0 min-w-0 border-0 p-0", className)} style={style}>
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
 * The palette grid's column counts: two rows of swatches on a wide screen and four on a phone, whatever the number of
 * palettes.
 *
 * @since 0.0.1
 */
export function paletteGridStyle(count: number): CSSProperties {
  return {
    "--palette-cols": Math.max(1, Math.ceil(count / 2)),
    "--palette-cols-sm": Math.max(1, Math.ceil(count / 4)),
  } as CSSProperties;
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

/**
 * The classes that point the hue tokens at a palette's custom properties, light and dark.
 */
const PALETTE_CLASSES = [
  "[--primary:var(--specimen-primary)]",
  "[--primary-foreground:var(--specimen-primary-foreground)]",
  "[--ring:var(--specimen-ring)]",
  "dark:[--primary:var(--specimen-primary-dark)]",
  "dark:[--primary-foreground:var(--specimen-primary-foreground-dark)]",
  "dark:[--ring:var(--specimen-ring-dark)]",
];

/**
 * Re-colors the whole page with `palette` while it is picked and differs from the default, and puts the page back when
 * the pick changes or the specimen leaves.
 */
function usePagePalette(palette: Palette | undefined, isDefault: boolean): void {
  useEffect(() => {
    if (palette === undefined || isDefault) {
      return undefined;
    }

    // The body, not `<html>`: the themes declare the hue tokens on `:root` and `.dark`, which would win there.
    const root = document.body;
    const style = paletteStyle(palette);

    root.classList.add(...PALETTE_CLASSES);

    for (const [name, value] of Object.entries(style)) {
      root.style.setProperty(name, String(value));
    }

    return () => {
      root.classList.remove(...PALETTE_CLASSES);

      for (const name of Object.keys(style)) {
        root.style.removeProperty(name);
      }
    };
  }, [palette, isDefault]);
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

function Demo({ name, version }: { readonly name: string; readonly version: string | undefined }): JSX.Element {
  const { default: Component } = use(demoModule(name));

  return <Component version={version} />;
}

/**
 * The specimen's heading: how many of the package's components the demo shows, when the demo lists them in `shows`.
 */
function SpecimenTitle({ name }: { readonly name: string }): JSX.Element {
  const { shows } = use(demoModule(name));
  const total = apiIndex === null ? 0 : componentCount(apiIndex.categories);

  if (shows === undefined || total === 0) {
    return <>Components</>;
  }

  const word = countWord(shows.length);

  return <>{`${word.charAt(0).toUpperCase()}${word.slice(1)} of ${String(total)}`}</>;
}

/**
 * A demo in a card with every palette the package ships and a reading-direction switch, so a reader sees the real
 * components in each theme and in right-to-left; the heading counts the components the demo shows against the
 * package's, and the caption names the package version and the palette count, all read at build.
 *
 * @remarks
 * A picked palette re-colors the whole page through the tokens that carry its hue (`--primary`,
 * `--primary-foreground`, `--ring`), read from each theme's `:root` and `.dark` blocks, and `Setup` imports its theme;
 * the reading direction applies to the demo alone.
 *
 * @since 0.0.1
 */
export function Specimen({ name }: SpecimenProps): JSX.Element {
  const { config } = useSite();
  const headingId = useId();
  const palettes = ownPackageFacts(config.id)?.palettes ?? [];
  const fallback = defaultPalette(palettes)?.id ?? "";
  const paletteId = usePickedPalette() ?? fallback;
  const [direction, setDirection] = useState<Direction>("ltr");
  const palette = palettes.find((candidate) => candidate.id === paletteId);
  const entry = siteEntry(config.id);

  usePagePalette(palette, paletteId === fallback);
  // The pick belongs to this page: leaving it puts the shared palette back.
  useEffect(() => () => pickPalette(undefined), []);

  return (
    <section
      aria-labelledby={headingId}
      className="not-prose flex flex-col overflow-hidden rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <h2 className="text-sm font-medium" id={headingId}>
          <SpecimenTitle name={name} />
          {palette === undefined ? null : (
            <>
              , in <span className="font-mono">{palette.id}</span>
            </>
          )}
        </h2>
        <RadioRow
          className="inline-flex gap-2"
          label="Reading direction"
          options={DIRECTIONS.map((id) => ({ id, label: id.toUpperCase() }))}
          renderOption={(option, checked) => (
            <span
              className={cn(
                "hit-area inline-flex h-8 items-center rounded-lg px-2.5 text-sm font-medium",
                checked ? "bg-muted" : "hover:bg-muted/50",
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
        <div className="overflow-x-auto border-b border-border px-3 pb-3">
          <RadioRow
            className="grid w-max grid-cols-[repeat(var(--palette-cols),28px)] gap-0.5 max-md:auto-rows-[44px] max-md:grid-cols-[repeat(var(--palette-cols-sm),44px)]"
            label="Palette"
            options={palettes.map((candidate) => ({ id: candidate.id, label: candidate.id }))}
            style={paletteGridStyle(palettes.length)}
            renderOption={(option, checked) => {
              const swatch = palettes.find((candidate) => candidate.id === option.id);

              return (
                <span className="inline-flex size-7 items-center justify-center max-md:size-11">
                  {swatch === undefined ? null : <Swatch checked={checked} palette={swatch} />}
                </span>
              );
            }}
            value={paletteId}
            onChange={pickPalette}
          />
        </div>
      )}
      <div data-specimen={name} dir={direction}>
        <DirectionProvider dir={direction}>
          <Demo name={name} version={config.version} />
        </DirectionProvider>
      </div>
      <p className="border-t border-border px-4 py-2 text-xs font-medium text-muted-foreground">
        Specimen renders {entry.packageName} {entry.version}
        {palettes.length === 0 ? null : ` with its ${String(palettes.length)} palettes`} · version from package.json
      </p>
    </section>
  );
}
