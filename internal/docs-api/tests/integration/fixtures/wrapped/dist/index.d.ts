import type { ComponentProps } from "react";

import type { Disclosure, Grid, Slots } from "../library/index.js";

type VariantProps<Variants> = { [Name in keyof Variants]?: keyof Variants[Name] | undefined };

interface PanelVariants {
  size: {
    sm: string;
    md: string;
    lg: string;
  };
}

/** Wraps a library's component and adds nothing. */
export type DisclosureProps = ComponentProps<typeof Disclosure>;

/** Wraps a library's component whose props are a union, and says what one of them does. */
export type SlotsProps = ComponentProps<typeof Slots> & {
  /** How many slots there are. */
  length: ComponentProps<typeof Slots>["length"];
};

/** Wraps an element, and adds variants and a prop. */
export interface PanelProps extends ComponentProps<"div">, VariantProps<PanelVariants> {
  /**
   * What the close button is called.
   *
   * @defaultValue `"Close"`
   */
  closeLabel?: string;
  side?: Pick<PanelSides, "side">["side"] | undefined;
}

interface PanelSides {
  side: "left" | "right";
}

/** Says what a prop of another part does here. */
export interface PanelTitleProps {
  /** The size of the text. */
  size?: PanelProps["size"];
}

/** Styles its element without extending it. */
export type BadgeProps = Omit<PanelProps, "side" | "size"> & {
  "aria-label"?: string | undefined;
  className?: string | undefined;
  id?: string;
};

/** Wraps a library's component with more props than a page lists. */
export interface GridProps extends ComponentProps<typeof Grid> {
  gap?: number;
}

/** Where a value is kept. */
export type Storage =
  | {
      /** How it is kept. */
      kind: "cookie";
      maxAgeDays: number;
    }
  | { kind: "file"; mode?: never; path: string }
  | { kind: "memory"; path?: never };

/** An error that names a class. */
export interface ClassError {
  className: string | undefined;
}

export type Dependency = ClassError | { optional: boolean };

/** Where a value is read from. Leaving `url` out does not say that `file` is needed: the third side has neither. */
export type Source = { file: string; url?: never } | { file?: never; url: string } | { file?: never; url?: never };

export { Grid } from "../library/index.js";

export type Brand = number & { readonly brand: true };

export type Compound<Variants> = VariantProps<Variants> & { classes?: string };
