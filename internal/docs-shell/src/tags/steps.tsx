import type { JSX, ReactNode } from "react";

/**
 * Props for {@link Steps}.
 *
 * @since 0.0.1
 */
export interface StepsProps {
  readonly children?: ReactNode;
}

/**
 * Numbers each `###` heading inside it as a step, with a rail joining them.
 *
 * @since 0.0.1
 */
export function Steps({ children }: StepsProps): JSX.Element {
  // A number is 29px wide, 14px to each side of the rail, so that the rail passes through its middle. The margin and
  // the start are those 14px too, the start with the rail and the padding before it.
  return (
    <div
      className="ms-3.5 flex flex-col gap-5 border-s border-border ps-7 [counter-reset:step] *:my-0 [&>h3]:relative [&>h3]:[counter-increment:step] [&>h3]:before:absolute [&>h3]:before:-start-10.75 [&>h3]:before:top-0 [&>h3]:before:flex [&>h3]:before:size-[29px] [&>h3]:before:items-center [&>h3]:before:justify-center [&>h3]:before:rounded-full [&>h3]:before:border [&>h3]:before:border-border [&>h3]:before:bg-background [&>h3]:before:font-mono [&>h3]:before:text-xs [&>h3]:before:content-[counter(step)]"
      data-slot="steps"
    >
      {children}
    </div>
  );
}
