import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";

import type { Appearance } from "#appearance";
import { AppearanceContext } from "#appearance-context";
import { staticAppearanceStore } from "#tests/unit/support/store";

describe("AppearanceContext", () => {
  test("should be a valid React context", () => {
    expect(AppearanceContext).toBeDefined();
    expect(AppearanceContext.Provider).toBeDefined();
  });

  test("should have null as default value", () => {
    // Render a component that consumes the context without a provider
    // Using React 19's use() would throw, so we test via Provider
    const TestConsumer = (): ReactElement => {
      return (
        <AppearanceContext.Consumer>
          {(value) => <span data-testid="value">{value === null ? "null" : "unexpected"}</span>}
        </AppearanceContext.Consumer>
      );
    };

    render(<TestConsumer />);

    expect(screen.getByTestId("value")).toHaveTextContent("null");
  });

  test("should provide a store through Provider", () => {
    const mockValue = staticAppearanceStore({
      isPending: false,
      colorScheme: "dark" as const,
      setAppearance: vi.fn(async (_value: Appearance) => {}),
      appearance: "dark" as const,
    });

    const TestConsumer = (): ReactElement => {
      return (
        <AppearanceContext.Consumer>
          {(value) => (
            <>
              <span data-testid="appearance">{value?.getSnapshot().appearance}</span>
              <span data-testid="resolved">{value?.getSnapshot().colorScheme}</span>
              <span data-testid="pending">{String(value?.getSnapshot().isPending)}</span>
            </>
          )}
        </AppearanceContext.Consumer>
      );
    };

    render(
      <AppearanceContext value={mockValue}>
        <TestConsumer />
      </AppearanceContext>,
    );

    expect(screen.getByTestId("appearance")).toHaveTextContent("dark");
    expect(screen.getByTestId("resolved")).toHaveTextContent("dark");
    expect(screen.getByTestId("pending")).toHaveTextContent("false");
  });
});
