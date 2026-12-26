import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";

import { Calendar } from "#components/calendar";
import type { CalendarProps } from "#components/calendar";
import { DirectionProvider } from "#components/direction";
import { addStylesheet } from "#tests/unit/support/stylesheet";

const JANUARY = new Date(2026, 0, 1);

/** Makes the runtime's default locale differ from DayPicker's, as a browser's can from the server's. */
function stubRuntimeLocale(locale: string): void {
  function format(this: Date, locales?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat(locales ?? locale, options).format(this);
  }

  vi.spyOn(Date.prototype, "toLocaleDateString").mockImplementation(format);
  vi.spyOn(Date.prototype, "toLocaleString").mockImplementation(format);
}

describe("calendar", () => {
  beforeEach(() => {
    stubRuntimeLocale("de-DE");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("without a locale, marks days the same whatever locale the runtime has", () => {
    const { container } = render(<Calendar defaultMonth={JANUARY} mode="single" />);

    expect(container.querySelector('button[data-day="1/15/2026"]')).toBeInTheDocument();
  });

  test("without a locale, lists the dropdown's months in DayPicker's own language", () => {
    render(
      <Calendar
        captionLayout="dropdown"
        defaultMonth={JANUARY}
        endMonth={new Date(2026, 11, 1)}
        startMonth={JANUARY}
      />,
    );

    expect(screen.getByRole("option", { name: "May" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Mai" })).not.toBeInTheDocument();
  });

  test("keeps each day's button when it renders again, so a click that began before is not lost", () => {
    const { rerender } = render(<Calendar defaultMonth={JANUARY} mode="single" />);
    const day = screen.getByRole("button", { name: /January 15th/ });

    rerender(<Calendar defaultMonth={JANUARY} mode="single" />);

    expect(screen.getByRole("button", { name: /January 15th/ })).toBe(day);
  });

  test("without a date to show yet, opens at the current month", () => {
    const { container } = render(
      <Calendar defaultMonth={undefined} endMonth={undefined} mode="single" month={undefined} />,
    );

    expect(container.querySelector("[data-today]")).toBeInTheDocument();
  });

  describe("the days of the months beside", () => {
    function countOutside(props: Pick<CalendarProps, "numberOfMonths" | "showOutsideDays">): number {
      const { container, unmount } = render(<Calendar defaultMonth={JANUARY} mode="range" {...props} />);
      const { length } = container.querySelectorAll('[data-outside="true"]:not([data-hidden="true"])');

      unmount();

      return length;
    }

    test("show around one month, and not between two, where a day would show twice", () => {
      expect(countOutside({})).toBeGreaterThan(0);
      expect(countOutside({ numberOfMonths: 2 })).toBe(0);
    });

    test("follow the app that says", () => {
      expect(countOutside({ numberOfMonths: 2, showOutsideDays: true })).toBeGreaterThan(0);
      expect(countOutside({ showOutsideDays: false })).toBe(0);
    });
  });

  test("draws a day that nobody can press at the size of one that is a button", async () => {
    await addStylesheet();

    function cellOf(calendar: ReactElement): CSSStyleDeclaration {
      const { container } = render(calendar);

      return getComputedStyle(container.querySelector('[data-day="2026-01-15"]')!);
    }

    const { fontSize, minWidth } = cellOf(<Calendar defaultMonth={JANUARY} />);

    expect({ fontSize, minWidth }).toEqual({ fontSize: "14px", minWidth: "28px" });
    expect(getComputedStyle(screen.getByText("15"))).toMatchObject({ fontSize });
  });

  test("draws no answer to the pointer on the button of a month nobody can go to", async () => {
    await addStylesheet();
    render(<Calendar defaultMonth={JANUARY} mode="single" startMonth={JANUARY} />);

    const [previous, next] = [/previous month/i, /next month/i].map((name) => screen.getByRole("button", { name }));

    expect(previous).toHaveAttribute("aria-disabled", "true");
    expect(getComputedStyle(previous!).pointerEvents).toBe("none");
    expect(getComputedStyle(next!).pointerEvents).not.toBe("none");
  });

  describe("reading direction", () => {
    async function pressLeftFromThe14th(): Promise<string | null> {
      const user = userEvent.setup();
      act(() => screen.getByRole("button", { name: /January 14/ }).focus());
      await user.keyboard("{ArrowLeft}");

      return document.activeElement?.textContent ?? null;
    }

    test("takes the arrow keys' direction from the provider", async () => {
      render(
        <DirectionProvider dir="rtl">
          <Calendar defaultMonth={JANUARY} mode="single" />
        </DirectionProvider>,
      );

      expect(await pressLeftFromThe14th()).toBe("15");
    });

    test("lets its own `dir` win over the provider", async () => {
      render(
        <DirectionProvider dir="rtl">
          <Calendar defaultMonth={JANUARY} dir="ltr" mode="single" />
        </DirectionProvider>,
      );

      expect(await pressLeftFromThe14th()).toBe("13");
    });

    test("sets no `dir` without a provider, so the page's own still applies", () => {
      const { container } = render(<Calendar defaultMonth={JANUARY} mode="single" />);

      expect(container.querySelector('[data-slot="calendar"]')).not.toHaveAttribute("dir");
    });
  });

  describe("with a button on each side of the title", () => {
    beforeAll(addStylesheet);

    /** The way the arrow of a month button points on screen. */
    function arrowOf(button: HTMLElement): "left" | "right" {
      const arrow = button.querySelector("svg")!;
      const pointsLeft = arrow.classList.contains("lucide-chevron-left");

      return pointsLeft === (getComputedStyle(arrow).rotate !== "180deg") ? "left" : "right";
    }

    test.each([1, 2])("pins the buttons to the row of the title with %i shown", (numberOfMonths) => {
      render(<Calendar defaultMonth={JANUARY} mode="single" navLayout="around" numberOfMonths={numberOfMonths} />);

      const previous = screen.getByRole("button", { name: /previous month/i });
      const next = screen.getByRole("button", { name: /next month/i });

      for (const button of [previous, next]) {
        const { position, top } = getComputedStyle(button);

        expect([position, top]).toEqual(["absolute", "0px"]);
        expect(getComputedStyle(button.parentElement!).position).toBe("relative");
      }

      expect(getComputedStyle(previous).insetInlineStart).toBe("0px");
      expect(getComputedStyle(next).insetInlineEnd).toBe("0px");
    });

    test.each(["around", "after", undefined] as const)("points each arrow away from the title with %s", (navLayout) => {
      const calendar = <Calendar defaultMonth={JANUARY} mode="single" {...(navLayout ? { navLayout } : {})} />;
      const { rerender } = render(calendar);

      expect(arrowOf(screen.getByRole("button", { name: /previous month/i }))).toBe("left");
      expect(arrowOf(screen.getByRole("button", { name: /next month/i }))).toBe("right");

      rerender(<DirectionProvider dir="rtl">{calendar}</DirectionProvider>);

      expect(arrowOf(screen.getByRole("button", { name: /previous month/i }))).toBe("right");
      expect(arrowOf(screen.getByRole("button", { name: /next month/i }))).toBe("left");

      // The page's own direction, with no provider: DayPicker is not told.
      rerender(<div dir="rtl">{calendar}</div>);

      expect(arrowOf(screen.getByRole("button", { name: /previous month/i }))).toBe("right");
      expect(arrowOf(screen.getByRole("button", { name: /next month/i }))).toBe("left");
    });
  });
});
