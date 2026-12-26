import type { Chevron, DayButton, Locale, Root, WeekNumber } from "@daypicker/react";
import { DayPicker, getDefaultClassNames, useDayPicker } from "@daypicker/react";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { ComponentProps, JSX } from "react";
import { useEffect, useRef } from "react";

import { Button } from "#components/button";
import { useDirection } from "#components/direction";
import { cn } from "#lib/utils";
import { buttonVariants } from "#variants/button";

/** Holds DayPicker's own default, since the runtime's locale can differ between the server and the browser. */
const DEFAULT_LOCALE_CODE = "en-US";

/** The months an app may not have yet, such as that of a date nobody has picked, which DayPicker refuses then. */
type MonthProp = "defaultMonth" | "endMonth" | "month";

/** Goes through the union over `mode`, so each mode keeps its own `selected` and `onSelect`. */
type OmitFromEach<Props, Name extends PropertyKey> = Props extends unknown ? Omit<Props, Name> : never;

// ── Component: Calendar ──────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @remarks A type alias, since DayPicker's props are a union over `mode` that only `&` distributes into.
 *
 * @since 0.3.16-canary.0
 */
type CalendarProps = OmitFromEach<ComponentProps<typeof DayPicker>, MonthProp> & {
  /**
   * How much the two month buttons stand out, as on `Button`.
   *
   * @defaultValue `"ghost"`
   */
  buttonVariant?: ComponentProps<typeof Button>["variant"];
  /**
   * Whether the header is a title, or selects for the month (`dropdown-months`), the year (`dropdown-years`) or both
   * (`dropdown`).
   *
   * @defaultValue `"label"`
   */
  captionLayout?: ComponentProps<typeof DayPicker>["captionLayout"];
  /**
   * The month shown at first; without it, the current one.
   */
  defaultMonth?: Date | undefined;
  /**
   * The days nobody can pick: a date, a list, a span such as `{ before: new Date() }`, or a function of the day.
   */
  disabled?: ComponentProps<typeof DayPicker>["disabled"];
  /**
   * The last month anyone can go to; without it, any, or the last of this year when the header has a select for the
   * year.
   */
  endMonth?: Date | undefined;
  /**
   * The language of the months, the days and the buttons' names; without it, US English.
   */
  locale?: ComponentProps<typeof DayPicker>["locale"];
  /**
   * What a click picks: one day (`single`), several (`multiple`), or a first and a last day (`range`). Without it the
   * days are not buttons.
   */
  mode?: ComponentProps<typeof DayPicker>["mode"];
  /**
   * The month shown, when your app keeps it; change it in `onMonthChange`.
   */
  month?: Date | undefined;
  /**
   * How many months show side by side.
   *
   * @defaultValue 1
   */
  numberOfMonths?: ComponentProps<typeof DayPicker>["numberOfMonths"];
  /**
   * Whether the weeks at the edges of a month show the days of the months beside it. With several months a day would
   * show in two of them.
   *
   * @defaultValue `true` for one month, `false` for several
   */
  showOutsideDays?: ComponentProps<typeof DayPicker>["showOutsideDays"];
  /**
   * The first month anyone can go to; without it, any, or one a century ago when the header has a select for the year.
   */
  startMonth?: ComponentProps<typeof DayPicker>["startMonth"];
};

/**
 * @since 0.3.16-canary.0
 */
function Calendar({
  buttonVariant = "ghost",
  captionLayout = "label",
  className,
  classNames,
  components,
  defaultMonth,
  endMonth,
  formatters,
  locale,
  month,
  numberOfMonths = 1,
  showOutsideDays = numberOfMonths === 1,
  ...props
}: CalendarProps): JSX.Element {
  const defaultClassNames = getDefaultClassNames();
  const direction = useDirection();
  const isNavAround = props.navLayout === "around";

  return (
    <DayPicker
      captionLayout={captionLayout}
      className={cn(
        "group/calendar bg-background p-2 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(7)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent",
        // DayPicker swaps the two arrows itself in this one layout, once `dir` tells it the direction.
        String.raw`rtl:not-[[data-nav-layout=around][dir=rtl]]:**:[.rdp-button\_next>svg]:rotate-180`,
        String.raw`rtl:not-[[data-nav-layout=around][dir=rtl]]:**:[.rdp-button\_previous>svg]:rotate-180`,
        className,
      )}
      classNames={{
        root: cn("w-fit", defaultClassNames.root),
        months: cn("relative flex flex-col gap-4 md:flex-row", defaultClassNames.months),
        month: cn("flex w-full flex-col gap-4", isNavAround && "relative", defaultClassNames.month),
        nav: cn("absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1", defaultClassNames.nav),
        button_previous: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-(--cell-size) p-0 select-none aria-disabled:pointer-events-none aria-disabled:opacity-50",
          isNavAround && "absolute inset-s-0 top-0",
          defaultClassNames.button_previous,
        ),
        button_next: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-(--cell-size) p-0 select-none aria-disabled:pointer-events-none aria-disabled:opacity-50",
          isNavAround && "absolute inset-e-0 top-0",
          defaultClassNames.button_next,
        ),
        month_caption: cn(
          "flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)",
          defaultClassNames.month_caption,
        ),
        dropdowns: cn(
          "flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium",
          defaultClassNames.dropdowns,
        ),
        dropdown_root: cn(
          "relative rounded-(--cell-radius) border border-transparent has-focus:outline-2 has-focus:outline-offset-2 has-focus:outline-ring has-focus:outline-solid",
          defaultClassNames.dropdown_root,
        ),
        dropdown: cn("absolute inset-0 bg-popover opacity-0", defaultClassNames.dropdown),
        caption_label: cn(
          "font-medium select-none",
          captionLayout === "label"
            ? "text-sm"
            : "flex h-8 items-center gap-1 rounded-(--cell-radius) ps-2 pe-1 text-sm [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
          defaultClassNames.caption_label,
        ),
        month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
        weekdays: cn("flex", defaultClassNames.weekdays),
        weekday: cn(
          "flex-1 rounded-(--cell-radius) text-[0.8rem] font-normal text-muted-foreground select-none",
          defaultClassNames.weekday,
        ),
        week: cn("mt-2 flex w-full", defaultClassNames.week),
        week_number_header: cn("w-(--cell-size) select-none", defaultClassNames.week_number_header),
        week_number: cn("text-[0.8rem] text-muted-foreground select-none", defaultClassNames.week_number),
        day: cn(
          "group/day relative aspect-square h-full w-full min-w-(--cell-size) content-center rounded-(--cell-radius) p-0 text-center text-sm select-none [&:last-child[data-selected=true]_button]:rounded-e-(--cell-radius)",
          props.showWeekNumber
            ? "[&:nth-child(2)[data-selected=true]_button]:rounded-s-(--cell-radius)"
            : "[&:first-child[data-selected=true]_button]:rounded-s-(--cell-radius)",
          defaultClassNames.day,
        ),
        range_start: cn(
          "relative isolate z-0 rounded-s-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:inset-e-0 after:w-4 after:bg-muted",
          defaultClassNames.range_start,
        ),
        range_middle: cn("rounded-none", defaultClassNames.range_middle),
        range_end: cn(
          "relative isolate z-0 rounded-e-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:inset-s-0 after:w-4 after:bg-muted",
          defaultClassNames.range_end,
        ),
        today: cn(
          "rounded-(--cell-radius) bg-muted text-foreground data-[selected=true]:rounded-none",
          defaultClassNames.today,
        ),
        outside: cn("text-muted-foreground aria-selected:text-muted-foreground", defaultClassNames.outside),
        disabled: cn("text-muted-foreground opacity-50", defaultClassNames.disabled),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Chevron: CalendarChevron,
        DayButton: CalendarDay,
        Root: CalendarRoot,
        WeekNumber: CalendarWeekNumber,
        ...components,
      }}
      formatters={{
        formatMonthDropdown: (date) => date.toLocaleString(locale?.code ?? DEFAULT_LOCALE_CODE, { month: "short" }),
        ...formatters,
      }}
      locale={locale}
      numberOfMonths={numberOfMonths}
      showOutsideDays={showOutsideDays}
      {...(defaultMonth === undefined ? {} : { defaultMonth })}
      {...(endMonth === undefined ? {} : { endMonth })}
      {...(month === undefined ? {} : { month })}
      // The hook answers `ltr` without a provider too, where the page's own `dir` has to keep applying.
      {...(direction === "rtl" ? { dir: direction } : {})}
      {...props}
    />
  );
}

// ── Component: CalendarChevron (internal) ────────────────────────────────────────────────────────────────────────────

/** Mirrors its arrow right to left, except where DayPicker has swapped the two arrows itself. */
function CalendarChevron({ className, orientation, ...props }: ComponentProps<typeof Chevron>): JSX.Element {
  if (orientation === "left") {
    return (
      <ChevronLeftIcon
        className={cn("size-4 rtl:not-in-[[data-nav-layout=around][dir=rtl]]:rotate-180", className)}
        {...props}
      />
    );
  }

  if (orientation === "right") {
    return (
      <ChevronRightIcon
        className={cn("size-4 rtl:not-in-[[data-nav-layout=around][dir=rtl]]:rotate-180", className)}
        {...props}
      />
    );
  }

  return <ChevronDownIcon className={cn("size-4", className)} {...props} />;
}

// ── Component: CalendarRoot (internal) ───────────────────────────────────────────────────────────────────────────────

function CalendarRoot({ rootRef, ...props }: ComponentProps<typeof Root>): JSX.Element {
  return <div ref={rootRef} data-slot="calendar" {...props} />;
}

// ── Component: CalendarWeekNumber (internal) ─────────────────────────────────────────────────────────────────────────

function CalendarWeekNumber({ children, ...props }: ComponentProps<typeof WeekNumber>): JSX.Element {
  return (
    <td {...props}>
      <div className="flex size-(--cell-size) items-center justify-center text-center">{children}</div>
    </td>
  );
}

// ── Component: CalendarDay (internal) ────────────────────────────────────────────────────────────────────────────────

/**
 * Gives a day's button the calendar's language, as a component of its own: a new one on each render of `Calendar` would
 * make every button again, and lose a click that began on the old one.
 */
function CalendarDay(props: ComponentProps<typeof DayButton>): JSX.Element {
  const { dayPickerProps } = useDayPicker();

  return <CalendarDayButton locale={dayPickerProps.locale} {...props} />;
}

// ── Component: CalendarDayButton ─────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface CalendarDayButtonProps extends ComponentProps<typeof DayButton> {
  /**
   * The language the button's `data-day` attribute writes the date in; without it, US English.
   */
  locale?: Partial<Locale> | undefined;
}

/**
 * @since 0.3.16-canary.0
 */
function CalendarDayButton({ className, day, locale, modifiers, ...props }: CalendarDayButtonProps): JSX.Element {
  const defaultClassNames = getDefaultClassNames();

  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (modifiers.focused) {
      ref.current?.focus();
    }
  }, [modifiers.focused]);

  return (
    <Button
      ref={ref}
      className={cn(
        "relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal group-data-focused/day:relative group-data-focused/day:z-10 group-data-focused/day:outline-2 group-data-focused/day:outline-offset-2 group-data-focused/day:outline-ring group-data-focused/day:outline-solid data-[range-end=true]:rounded-(--cell-radius) data-[range-end=true]:rounded-e-(--cell-radius) data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-muted data-[range-middle=true]:text-foreground data-[range-start=true]:rounded-(--cell-radius) data-[range-start=true]:rounded-s-(--cell-radius) data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground dark:hover:text-foreground [&>span]:text-xs [&>span]:opacity-70",
        defaultClassNames.day,
        className,
      )}
      data-day={day.date.toLocaleDateString(locale?.code ?? DEFAULT_LOCALE_CODE)}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      data-range-start={modifiers.range_start}
      data-selected-single={
        modifiers.selected && !modifiers.range_start && !modifiers.range_end && !modifiers.range_middle
      }
      size="icon"
      variant="ghost"
      {...props}
    />
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Calendar, CalendarDayButton };
export type { CalendarDayButtonProps, CalendarProps };
