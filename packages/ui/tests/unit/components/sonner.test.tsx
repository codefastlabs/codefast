import type { AppearanceState, AppearanceStore, ColorScheme } from "@codefast/theme";
import { AppearanceContext } from "@codefast/theme/appearance-context";
import { act, render, screen } from "@testing-library/react";
import type { CSSProperties } from "react";

import { toast, Toaster } from "#components/sonner";

/** A store whose color scheme the test sets, standing in for `AppearanceProvider`. */
function appearanceStore(colorScheme: ColorScheme): AppearanceStore & { setColorScheme: (next: ColorScheme) => void } {
  const listeners = new Set<() => void>();
  let state: AppearanceState = {
    appearance: "automatic",
    colorScheme,
    isPending: false,
    setAppearance: async () => {},
  };

  return {
    getServerSnapshot: () => state,
    getSnapshot: () => state,
    setColorScheme: (next) => {
      state = { ...state, colorScheme: next };
      listeners.forEach((listener) => {
        listener();
      });
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
}

function toasterOf(container: HTMLElement): HTMLElement {
  const toaster = container.querySelector<HTMLElement>("[data-sonner-toaster]");
  if (toaster === null) {
    throw new Error("Toaster rendered no toast list");
  }
  return toaster;
}

describe("toaster", () => {
  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
  });

  test.each<ColorScheme>(["light", "dark"])(
    "renders toasts in the %s color scheme from @codefast/theme",
    async (scheme) => {
      const { container } = render(
        <AppearanceContext value={appearanceStore(scheme)}>
          <Toaster />
        </AppearanceContext>,
      );

      act(() => {
        toast("Saved");
      });
      await screen.findByText("Saved");

      expect(toasterOf(container)).toHaveAttribute("data-sonner-theme", scheme);
    },
  );

  test("follows a color scheme change without remounting", async () => {
    const store = appearanceStore("light");
    const { container } = render(
      <AppearanceContext value={store}>
        <Toaster />
      </AppearanceContext>,
    );

    act(() => {
      toast("Saved");
    });
    await screen.findByText("Saved");
    expect(toasterOf(container)).toHaveAttribute("data-sonner-theme", "light");

    act(() => {
      store.setColorScheme("dark");
    });

    expect(toasterOf(container)).toHaveAttribute("data-sonner-theme", "dark");
  });

  test("adds a style and an icon to its own, and lets each key be replaced", async () => {
    const { container } = render(
      <AppearanceContext value={appearanceStore("light")}>
        <Toaster
          icons={{ success: <svg data-testid="own-icon" /> }}
          style={{ "--normal-border": "red", zIndex: 40 } as CSSProperties}
        />
      </AppearanceContext>,
    );

    act(() => {
      toast.success("Saved");
      toast.info("Read this");
    });

    const saved = await screen.findByText("Saved");
    const info = await screen.findByText("Read this");
    const { style } = toasterOf(container);

    expect(saved.closest("li")).toContainElement(screen.getByTestId("own-icon"));
    expect(info.closest("li")?.querySelector("[data-icon] svg")).toHaveClass("lucide-info");
    expect(style.zIndex).toBe("40");
    expect(style.getPropertyValue("--normal-border")).toBe("red");
    expect(style.getPropertyValue("--normal-bg")).toBe("var(--popover)");
    expect(style.getPropertyValue("--normal-text")).toBe("var(--popover-foreground)");
    expect(style.getPropertyValue("--border-radius")).toBe("var(--radius)");
  });

  test("requires an AppearanceProvider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Toaster />)).toThrow("useAppearance must be used within an AppearanceProvider");
  });
});
