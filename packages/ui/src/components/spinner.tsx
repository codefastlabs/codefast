import * as VisuallyHidden from "radix-ui/visually-hidden";
import type { ComponentProps, CSSProperties, ReactNode } from "react";

import { cn } from "#lib/utils";

// ── Component: Spinner ───────────────────────────────────────────────────────────────────────────────────────────────

const SPINNER_COUNT = 8;

/**
 * @since 0.3.16-canary.0
 */
interface SpinnerProps extends ComponentProps<"span"> {
  /**
   * While `false`, renders the children alone, or nothing when there are none.
   *
   * @defaultValue true
   */
  loading?: boolean;
}

/**
 * @since 0.3.16-canary.0
 */
function Spinner({ children, className, loading = true, ...props }: SpinnerProps): ReactNode {
  if (!loading) {
    return children;
  }

  const spinner = (
    <span
      // A part that draws its icons smaller or larger sets the variable, and a size given here still wins over it.
      className={cn(
        "relative flex size-(--spinner-size,--spacing(4)) items-center justify-center opacity-60",
        className,
      )}
      data-slot="spinner"
      {...props}
    >
      {Array.from({ length: SPINNER_COUNT }, (_, index) => (
        <span
          key={index}
          className="absolute h-full rotate-(--spinner-rotate) before:block before:h-1/3 before:w-full before:animate-out before:rounded-full before:bg-current before:delay-(--spinner-delay) before:animation-duration-(--spinner-duration) before:fade-out-25 before:repeat-infinite"
          style={
            {
              "--spinner-delay": `-${((SPINNER_COUNT - index) * 100).toString()}ms`,
              "--spinner-duration": `${(SPINNER_COUNT * 100).toString()}ms`,
              "--spinner-rotate": `${((360 / SPINNER_COUNT) * index).toString()}deg`,
              width: `${(100 / SPINNER_COUNT).toString()}%`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );

  if (children === undefined) {
    return spinner;
  }

  return (
    // In a flex parent the children lose the parent's gap to this box, so it lays them out the same way.
    <span className="relative [flex-direction:inherit] gap-[inherit] [:where(.flex,.inline-flex)>&]:flex">
      <span aria-hidden className="invisible contents">
        {children}
      </span>
      <VisuallyHidden.Root>{children}</VisuallyHidden.Root>
      <span className="absolute inset-0 flex items-center justify-center">{spinner}</span>
    </span>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Spinner };
export type { SpinnerProps };
