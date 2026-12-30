import { MARK_BACKGROUNDS, MARK_COLORS } from "#site/brand";

/**
 * A picture of the brand page: one that hands over its files, the space the mark keeps clear, or the sizes it is for.
 *
 * @since 0.0.5
 */
export type BrandPictureId =
  | "appIcon"
  | "lockupHorizontal"
  | "lockupHorizontalDark"
  | "lockupStacked"
  | "lockupStackedDark"
  | "markDark"
  | "markLight"
  | "markOneInk"
  | "size"
  | "space";

/**
 * What tells a file from another of the same format beside the same picture.
 *
 * @since 0.0.5
 */
export type BrandFileUse = "black" | "onDark" | "onLight" | "white";

/**
 * A file of the logo that the hub serves for others to use.
 *
 * @since 0.0.5
 */
export interface BrandFile {
  readonly format: "PNG" | "SVG";
  readonly path: string;
  readonly use?: BrandFileUse | undefined;
}

/**
 * What the brand page calls a file: its format, then what tells it from another of that format.
 *
 * @since 0.0.5
 */
export function brandFileName({ format, use }: BrandFile, uses: Readonly<Record<BrandFileUse, string>>): string {
  return use === undefined ? format : `${format}, ${uses[use]}`;
}

/**
 * A picture of the brand page: the file it shows, the background that file is for, and the files to save.
 *
 * @since 0.0.5
 */
export interface BrandPicture {
  readonly background: string;
  readonly files: ReadonlyArray<BrandFile>;
  /** How tall the background is, in pixels. */
  readonly height: number;
  readonly id: BrandPictureId;
  readonly image: { readonly height: number; readonly path: string; readonly width: number };
}

function markPicture(
  id: BrandPictureId,
  background: string,
  files: readonly [shown: BrandFile, ...rest: Array<BrandFile>],
): BrandPicture {
  return { background, files, height: 240, id, image: { height: 128, path: files[0].path, width: 128 } };
}

/** A lockup's picture, which shows the SVG file and hands over the PNG beside it. */
function lockupPicture(
  id: BrandPictureId,
  background: string,
  name: string,
  { height, image }: { readonly height: number; readonly image: Omit<BrandPicture["image"], "path"> },
): BrandPicture {
  const svg = `/brand/${name}.svg`;

  return {
    background,
    files: [
      { format: "SVG", path: svg },
      { format: "PNG", path: `/brand/${name}.png` },
    ],
    height,
    id,
    image: { ...image, path: svg },
  };
}

const HORIZONTAL = { height: 180, image: { height: 93, width: 324 } } as const;
const STACKED = { height: 220, image: { height: 168, width: 240 } } as const;

/**
 * The pictures of the brand page, in the order it shows them.
 *
 * @since 0.0.5
 */
export const BRAND_PICTURES: Readonly<Record<"lockup" | "mark", ReadonlyArray<BrandPicture>>> = {
  lockup: [
    lockupPicture("lockupHorizontal", MARK_BACKGROUNDS.white, "lockup-horizontal", HORIZONTAL),
    lockupPicture("lockupHorizontalDark", MARK_BACKGROUNDS.dark, "lockup-horizontal-dark", HORIZONTAL),
    lockupPicture("lockupStacked", MARK_BACKGROUNDS.white, "lockup-stacked", STACKED),
    lockupPicture("lockupStackedDark", MARK_BACKGROUNDS.dark, "lockup-stacked-dark", STACKED),
  ],
  mark: [
    markPicture("markLight", MARK_BACKGROUNDS.light, [{ format: "SVG", path: "/brand/mark.svg" }]),
    markPicture("markDark", MARK_BACKGROUNDS.dark, [{ format: "SVG", path: "/brand/mark-dark.svg" }]),
    markPicture("markOneInk", MARK_COLORS.sky600.hex, [
      { format: "SVG", path: "/brand/mark-white.svg", use: "white" },
      { format: "SVG", path: "/brand/mark-mono.svg", use: "black" },
    ]),
    markPicture("appIcon", "var(--muted)", [{ format: "PNG", path: "/icon-512.png" }]),
  ],
};

/**
 * The files of the mark for 32px and below.
 *
 * @since 0.0.5
 */
export const SMALL_MARK_FILES: ReadonlyArray<BrandFile> = [
  { format: "SVG", path: "/brand/mark-small.svg", use: "onLight" },
  { format: "SVG", path: "/brand/mark-small-dark.svg", use: "onDark" },
];
