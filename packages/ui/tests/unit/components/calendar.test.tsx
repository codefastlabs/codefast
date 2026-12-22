import { render, screen } from "@testing-library/react";

import { Calendar } from "#components/calendar";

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
});
