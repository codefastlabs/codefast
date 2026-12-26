import type { ComponentPropsWithRef, MouseEventHandler, ReactNode } from "react";

interface ScopeProps {
  __scopeDisclosure?: string;
}

interface DisclosureBaseProps extends Omit<ComponentPropsWithRef<"div">, "onSelect">, ScopeProps {
  /**
   * Whether it takes no input.
   *
   * @default false
   */
  disabled?: boolean;
  /**
   * The reading direction.
   *
   * @default ltr
   */
  dir?: Direction;
  /** Called with the native event, not React's. */
  onSelect?(event: Event): void;
  /** @default ' : ' */
  separator?: string;
  onOpenChange?(open: boolean): void;
  /** @internal */
  probe?: string;
  "aria-label"?: string;
  children?: ReactNode;
  className?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
}

type Direction = "ltr" | "rtl";

interface DisclosureSingleProps extends DisclosureBaseProps {
  type: "single";
  /** What is open. */
  value?: string;
  /** Whether the open one can be closed. */
  collapsible?: boolean;
}

interface DisclosureMultipleProps extends DisclosureBaseProps {
  type: "multiple";
  /** What is open. */
  value?: Array<string>;
}

export declare function Disclosure(props: DisclosureMultipleProps | DisclosureSingleProps): ReactNode;

interface SlotsBaseProps {
  length: number;
  onComplete?(value: string): void;
}

/** Draws its content itself, or takes it as children, never both. */
type SlotsProps = SlotsBaseProps &
  ({ children: ReactNode; render?: never } | { children?: never; render: (length: number) => ReactNode });

export declare function Slots(props: SlotsProps): ReactNode;

/** A library's component with more props than a page lists. */
export interface GridProps {
  column01?: number;
  column02?: number;
  column03?: number;
  column04?: number;
  column05?: number;
  column06?: number;
  column07?: number;
  column08?: number;
  column09?: number;
  column10?: number;
  column11?: number;
  column12?: number;
  column13?: number;
  column14?: number;
  column15?: number;
  column16?: number;
  column17?: number;
  column18?: number;
  column19?: number;
  column20?: number;
  column21?: number;
  column22?: number;
  column23?: number;
  column24?: number;
  column25?: number;
  column26?: number;
  column27?: number;
  column28?: number;
  column29?: number;
  column30?: number;
  column31?: number;
}

export declare function Grid(props: GridProps): ReactNode;
