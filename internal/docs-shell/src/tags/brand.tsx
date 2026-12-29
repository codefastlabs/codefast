import { Button } from "@codefast/ui/button";
import { cn } from "@codefast/ui/lib/utils";
import type { TagProps } from "@internal/docs-content/vocabulary";
import { DownloadIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";

import { useMessages } from "#messages/context";
import { EmptyCell } from "#parts/api/member-cells";
import { CELL_CODE_CLASS, MobileLabel, StackedTable } from "#parts/stacked-table";
import type { MarkTone } from "#site/brand";
import { MARK_BACKGROUNDS, MARK_COLOR_LIST, MARK_COLORS, MARK_TONES, TYPE_WEIGHTS, readThemeTokens } from "#site/brand";

import themeCss from "@codefast/ui/css/themes/sky.css?raw";

function Mark({
  label,
  size,
  tone,
}: {
  readonly label?: string;
  readonly size: number;
  readonly tone: MarkTone;
}): JSX.Element {
  return (
    <svg
      aria-hidden={label === undefined ? true : undefined}
      aria-label={label}
      height={size}
      role={label === undefined ? undefined : "img"}
      viewBox="0 0 64 64"
      width={size}
    >
      <rect fill={tone.lead} height="24" rx="6" width="24" x="4" y="4" />
      <rect fill={tone.ink} fillOpacity="0.4" height="24" rx="6" width="24" x="36" y="4" />
      <rect fill={tone.ink} fillOpacity="0.4" height="24" rx="6" width="24" x="4" y="36" />
      <rect fill={tone.ink} fillOpacity="0.15" height="24" rx="6" width="24" x="36" y="36" />
    </svg>
  );
}

const TILE_CLASS = "flex items-center justify-center rounded-2xl";
const DARK_TILE_CLASS = `${TILE_CLASS} ring-1 ring-foreground/10`;

/**
 * Props for {@link MarkSpecimen}.
 *
 * @since 0.0.1
 */
export type MarkSpecimenProps = TagProps<"MarkSpecimen">;

/**
 * The mark, or the lockup of mark and wordmark, on a light tile and a dark one, in the colors of the downloadable files.
 *
 * @since 0.0.1
 */
export function MarkSpecimen({ variant = "mark" }: MarkSpecimenProps): JSX.Element {
  const { brand } = useMessages();

  if (variant === "lockup") {
    return (
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-4">
        {(["light", "dark"] as const).map((scheme) => (
          <div
            key={scheme}
            className={`${DARK_TILE_CLASS} h-[180px] gap-4`}
            style={{ background: scheme === "light" ? MARK_BACKGROUNDS.white : MARK_BACKGROUNDS.dark }}
          >
            <Mark size={40} tone={MARK_TONES[scheme]} />
            <span
              className="text-4xl leading-10 font-semibold tracking-tight"
              style={{ color: MARK_TONES[scheme].ink }}
            >
              codefast
            </span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-4">
      <div className={`${TILE_CLASS} h-[280px]`} style={{ background: MARK_BACKGROUNDS.light }}>
        <Mark label={brand.markOnLight} size={144} tone={MARK_TONES.light} />
      </div>
      <div className={`${DARK_TILE_CLASS} h-[280px]`} style={{ background: MARK_BACKGROUNDS.dark }}>
        <Mark label={brand.markOnDark} size={144} tone={MARK_TONES.dark} />
      </div>
    </div>
  );
}

/**
 * The mark's colors, one swatch card each.
 *
 * @since 0.0.1
 */
export function MarkColors(): JSX.Element {
  const { brand } = useMessages();

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-4">
      {MARK_COLOR_LIST.map((id) => (
        <div key={id} className="overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10">
          <div
            className="h-22 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)]"
            style={{ background: MARK_COLORS[id].hex }}
          />
          <div className="flex flex-col gap-0.5 p-3">
            <span className="text-sm font-medium">{MARK_COLORS[id].name}</span>
            <span className="text-sm text-muted-foreground">{brand.roles[id]}</span>
            <span className="mt-1 font-mono text-xs text-muted-foreground">{MARK_COLORS[id].hex}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

const tokenValues = readThemeTokens(themeCss);

/** The cell of a token's value in one color scheme, empty where the theme file gives none. */
function SwatchCell({ label, value }: { readonly label: string; readonly value: string | undefined }): JSX.Element {
  return value === undefined ? (
    <EmptyCell />
  ) : (
    <td>
      <MobileLabel>{label}</MobileLabel>
      <span className="flex items-start gap-2">
        <span
          aria-hidden
          className="mt-0.5 size-4 shrink-0 rounded-sm ring-1 ring-foreground/10"
          style={{ background: value }}
        />
        <code className={cn(CELL_CODE_CLASS, "leading-5 md:whitespace-nowrap")}>{value}</code>
      </span>
    </td>
  );
}

/**
 * Props for {@link ThemeToken}.
 *
 * @since 0.0.1
 */
export type ThemeTokenProps = TagProps<"ThemeToken">;

/**
 * One row of {@link ThemeTokens}: the token, the role the page gives it, and its light and dark values from the theme
 * file the sites load.
 *
 * @since 0.0.1
 */
export function ThemeToken({ name, role }: ThemeTokenProps): JSX.Element {
  const { brand } = useMessages();
  const values = tokenValues(name);

  return (
    <tr>
      <td>
        <code className={CELL_CODE_CLASS}>{name}</code>
      </td>
      <td>
        <MobileLabel>{brand.role}</MobileLabel>
        {role}
      </td>
      <SwatchCell label={brand.light} value={values.light} />
      <SwatchCell label={brand.dark} value={values.dark} />
    </tr>
  );
}

/**
 * The interface tokens the brand rests on, with the values `@codefast/ui`'s sky theme gives them; on a phone each row
 * stacks into a card.
 *
 * @since 0.0.1
 */
export function ThemeTokens({ children }: { readonly children?: ReactNode }): JSX.Element {
  const { brand } = useMessages();

  return (
    <StackedTable label={brand.tokens}>
      <caption className="sr-only">{brand.tokensCaption}</caption>
      <thead>
        <tr>
          {[brand.token, brand.role, brand.light, brand.dark].map((heading) => (
            <th key={heading} scope="col">
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </StackedTable>
  );
}

/**
 * Props for {@link TypeSpecimen}.
 *
 * @since 0.0.1
 */
export interface TypeSpecimenProps extends TagProps<"TypeSpecimen"> {
  readonly children?: ReactNode;
}

/**
 * The typeface: a large specimen beside its name, the page's notes on it and the weights the interface sets.
 *
 * @since 0.0.1
 */
export function TypeSpecimen({ children, family }: TypeSpecimenProps): JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-8 rounded-xl bg-card p-8 shadow-xs ring-1 ring-foreground/10">
      <div aria-hidden className="flex-[0_1_200px] text-[128px] leading-[128px] font-semibold tracking-tighter">
        Aa
      </div>
      <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-3">
        <span className="text-2xl font-semibold tracking-tight">{family}</span>
        <div className="text-sm text-muted-foreground">{children}</div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xl">
          {TYPE_WEIGHTS.map((entry) => (
            <span key={entry.weight} style={{ fontWeight: entry.weight }}>
              {entry.name} {entry.weight}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Props for {@link Download}.
 *
 * @since 0.0.1
 */
export type DownloadProps = TagProps<"Download">;

/**
 * One file of {@link Downloads}: what it is, its format from its extension, and a button that saves it.
 *
 * @since 0.0.1
 */
export function Download({ file, label, note }: DownloadProps): JSX.Element {
  const { brand } = useMessages();
  const format = (file.split(".").at(-1) ?? "").toUpperCase();

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border px-4 py-3 first:border-t-0">
      <span className="flex min-w-0 flex-[1_1_260px] flex-col">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-sm text-muted-foreground">{note}</span>
      </span>
      <span className="ms-auto flex items-center gap-4">
        <span className="font-mono text-xs whitespace-nowrap text-muted-foreground">{format}</span>
        <Button asChild className="hit-area" variant="outline">
          <a aria-label={brand.downloadFile(label)} download="" href={file}>
            <DownloadIcon aria-hidden />
            {brand.download}
          </a>
        </Button>
      </span>
    </li>
  );
}

/**
 * The files the site serves for others to use, one row each.
 *
 * @since 0.0.1
 */
export function Downloads({ children }: { readonly children?: ReactNode }): JSX.Element {
  return (
    <ul className="overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10" role="list">
      {children}
    </ul>
  );
}
