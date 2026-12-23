import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Calendar } from "#components/calendar";
import { DirectionProvider } from "#components/direction";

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
});
