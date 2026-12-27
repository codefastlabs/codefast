import { act, cleanup, renderHook } from "@testing-library/react";

import { pickPalette, usePickedPalette } from "#tags/palette-store";

afterEach(() => {
  pickPalette(undefined);
  cleanup();
});

describe("usePickedPalette", () => {
  it("follows the palette a page picks, and clears with it", () => {
    const { result } = renderHook(() => usePickedPalette());

    expect(result.current).toBeUndefined();

    act(() => {
      pickPalette("rose");
    });

    expect(result.current).toBe("rose");

    act(() => {
      pickPalette(undefined);
    });

    expect(result.current).toBeUndefined();
  });
});
