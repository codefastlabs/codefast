import { Button } from "@codefast/ui/button";
import { cn } from "@codefast/ui/lib/utils";
import type { TagProps } from "@internal/docs-content/vocabulary";
import { DownloadIcon } from "lucide-react";
import type { CSSProperties, JSX, ReactNode } from "react";

import { useMessages } from "#messages/context";
import { EmptyCell } from "#parts/api/member-cells";
import { BrandMark, MarkTiles, Wordmark } from "#parts/brand-mark";
import { CELL_CODE_CLASS, MobileLabel, StackedTable } from "#parts/stacked-table";
import { MARK_COLOR_LIST, MARK_COLORS, TYPE_WEIGHTS, readThemeTokens } from "#site/brand";
import type { BrandFile, BrandPictureId } from "#site/brand-pictures";
import { BRAND_PICTURES, brandFileName, SMALL_MARK_FILES } from "#site/brand-pictures";
import { withInlineCode } from "#tags/feature";

import themeCss from "@codefast/ui/css/themes/sky.css?raw";

interface PictureCardProps {
  readonly children: ReactNode;
  readonly className?: string | undefined;
  readonly files?: ReadonlyArray<BrandFile> | undefined;
  readonly id: BrandPictureId;
  readonly style?: CSSProperties | undefined;
}

/** A picture over its caption, with a button for each of its files. */
function PictureCard({ children, className, files = [], id, style }: PictureCardProps): JSX.Element {
  const { brand } = useMessages();
  const { alt, name, note } = brand.pictures[id];

  return (
    <figure className="flex flex-col overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10">
      <div className={cn("flex items-center justify-center", className)} style={style}>
        {children}
      </div>
      <figcaption className="flex min-h-13 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border py-3 ps-4 pe-3">
        <span className="flex min-w-0 flex-col text-sm">
          <span className="font-medium">{name}</span>
          {note === undefined ? null : <span className="text-muted-foreground">{note}</span>}
        </span>
        {files.length === 0 ? null : (
          <span className="flex shrink-0 gap-2">
            {files.map((file) => {
              const label = brandFileName(file, brand.uses);

              return (
                <Button key={file.path} asChild className="hit-area" size="sm" variant="outline">
                  <a aria-label={brand.download(label, alt)} download="" href={file.path}>
                    <DownloadIcon aria-hidden />
                    {label}
                  </a>
                </Button>
              );
            })}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

/** Where the ticks of the grid's ruler stand, in units of the mark: its margins, its tiles and the gap between them. */
const RULER = [0, 4, 28, 36, 60, 64] as const;

/** The mark on its grid of 64 units, inside the space it keeps clear: the width of one tile, 24 units, on every side. */
function MarkGrid({ label }: { readonly label: string }): JSX.Element {
  const lines = Array.from({ length: 17 }, (_, index) => index * 4);

  return (
    <svg aria-label={label} className="h-auto w-full max-w-[336px]" role="img" viewBox="-24 -24 112 112">
      <rect
        className="fill-none stroke-(--mark-lead)"
        height="111.5"
        rx="2"
        strokeDasharray="2 2"
        strokeWidth="0.5"
        width="111.5"
        x="-23.75"
        y="-23.75"
      />
      <path
        className="stroke-border"
        d={lines.map((at) => `M${String(at)} 0v64M0 ${String(at)}h64`).join("")}
        strokeWidth="0.33"
      />
      <MarkTiles />
      <path
        className="stroke-muted-foreground"
        d={`M0-5h64${RULER.map((at) => `M${String(at)}-6.5v3`).join("")}M76-23.5v23M74.5-23.5h3M74.5-0.5h3`}
        strokeWidth="0.33"
      />
      <g className="fill-muted-foreground" fontSize="4" textAnchor="middle">
        {RULER.slice(1).map((end, index) => {
          const start = RULER[index] ?? 0;

          return (
            <text key={end} x={(start + end) / 2} y="-9.5">
              {end - start}
            </text>
          );
        })}
        <text textAnchor="start" x="80" y="-10.5">
          24
        </text>
      </g>
    </svg>
  );
}

const SIZE_CLASS = "font-mono text-xs text-muted-foreground";

/** The mark at the sizes it is for, then the smallest lockup. */
function MarkSizes(): JSX.Element {
  const { brand } = useMessages();

  return (
    <>
      <span className="flex items-end justify-center gap-8">
        {[16, 24, 32, 48].map((size) => (
          <span key={size} className="flex flex-col items-center gap-3">
            <svg aria-hidden height={size} viewBox="0 0 64 64" width={size}>
              <MarkTiles isSmall={size <= 32} />
            </svg>
            <span className={SIZE_CLASS}>{size}px</span>
          </span>
        ))}
      </span>
      <span className="flex flex-col items-center gap-3">
        <span className="flex items-center gap-2">
          <BrandMark />
          <Wordmark />
        </span>
        <span className={SIZE_CLASS}>{brand.smallest("16px", "14px")}</span>
      </span>
    </>
  );
}

/** Keeps a background that is what the page shows, where the reader's system sets its own colors. */
const OWN_COLORS_CLASS = "forced-color-adjust-none";

const PAIR_CLASS = "grid gap-4 md:grid-cols-2";

/**
 * Props for {@link MarkSpecimen}.
 *
 * @since 0.0.1
 */
export type MarkSpecimenProps = TagProps<"MarkSpecimen">;

/**
 * The logo as its files show it, each picture with the buttons that save it: the `mark`, its `lockup` with the wordmark,
 * or the `space` it keeps clear and the sizes it is for.
 *
 * @since 0.0.1
 */
export function MarkSpecimen({ variant = "mark" }: MarkSpecimenProps): JSX.Element {
  const { brand } = useMessages();

  if (variant === "space") {
    return (
      <div className={PAIR_CLASS}>
        <PictureCard className="flex-1 p-6" id="space">
          <MarkGrid label={brand.pictures.space.alt} />
        </PictureCard>
        <PictureCard className="min-h-50 flex-1 flex-col gap-8 p-6" files={SMALL_MARK_FILES} id="size">
          <MarkSizes />
        </PictureCard>
      </div>
    );
  }

  return (
    <div className={PAIR_CLASS}>
      {BRAND_PICTURES[variant].map(({ background, files, height, id, image }) => (
        <PictureCard key={id} className={OWN_COLORS_CLASS} files={files} id={id} style={{ background, height }}>
          <img
            alt={brand.pictures[id].alt}
            className="h-auto max-w-full"
            height={image.height}
            src={image.path}
            width={image.width}
          />
        </PictureCard>
      ))}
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
            className={cn(
              "h-22 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)]",
              OWN_COLORS_CLASS,
            )}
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
          className={cn("mt-0.5 size-4 shrink-0 rounded-sm ring-1 ring-foreground/10", OWN_COLORS_CLASS)}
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
 * Props for {@link Name}.
 *
 * @since 0.0.5
 */
export type NameProps = TagProps<"Name">;

/**
 * One row of {@link Names}: how a name is written, what it stands for and the spelling to avoid.
 *
 * @since 0.0.5
 */
export function Name({ avoid, use, write }: NameProps): JSX.Element {
  const { names } = useMessages().brand;

  return (
    <tr>
      <td className="font-medium">{withInlineCode(write)}</td>
      <td>
        <MobileLabel>{names.use}</MobileLabel>
        {use}
      </td>
      <td>
        <MobileLabel>{names.avoid}</MobileLabel>
        {avoid}
      </td>
    </tr>
  );
}

/**
 * The names of the project and how to write them; on a phone each row stacks into a card.
 *
 * @since 0.0.5
 */
export function Names({ children }: { readonly children?: ReactNode }): JSX.Element {
  const { names } = useMessages().brand;

  return (
    <StackedTable label={names.label}>
      <caption className="sr-only">{names.caption}</caption>
      <thead>
        <tr>
          {[names.write, names.use, names.avoid].map((heading) => (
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
