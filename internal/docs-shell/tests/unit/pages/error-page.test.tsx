import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";

import { ModuleLoadError } from "#lib/module-cache";
import { ErrorPage } from "#pages/error-page";
import { atPath } from "#tests/unit/support/router";
import { createMemoryConsentStorage, createTestRuntime, renderInSite, TestSite } from "#tests/unit/support/site";

const LATE_SCRIPT = new ModuleLoadError('The docs page "intro" did not load');

const reload = vi.fn();

function open(error: Error): void {
  renderInSite(<ErrorPage error={error} reset={() => {}} />);
}

beforeEach(() => {
  vi.stubGlobal("location", { reload });
});

afterEach(() => {
  cleanup();
  reload.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("ErrorPage", () => {
  it("says that the page did not open, and leads on", () => {
    open(new Error("a bug"));

    const main = within(screen.getByRole("main"));

    expect(main.getByRole("heading", { level: 1 }).textContent).toBe("This page did not open");
    expect(main.getByRole("link", { name: "Go to the overview" }).getAttribute("href")).toBe("/");
    expect(reload).not.toHaveBeenCalled();

    fireEvent.click(main.getByRole("button", { name: "Reload the page" }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("opens the document of a page whose script did not come, and shows no message on the way", () => {
    open(LATE_SCRIPT);

    expect(reload).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("main").textContent).toBe("");
  });

  it("shows the message for such a page to a visitor who is offline", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    open(LATE_SCRIPT);

    expect(screen.getByRole("heading", { name: "This page did not open" })).toBeDefined();
    expect(reload).not.toHaveBeenCalled();
  });

  it("gives the cause to the log of a build", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    vi.stubGlobal("window", undefined);
    renderToString(
      atPath(
        "/",
        <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
          <ErrorPage error={LATE_SCRIPT} reset={() => {}} />
        </TestSite>,
      ),
    );

    expect(log).toHaveBeenCalledWith(LATE_SCRIPT);
  });
});
