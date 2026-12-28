/** Puts a finger or a mouse in the visitor's hand, until `vi.unstubAllGlobals()`. A test without this has neither. */
export function stubPointer(pointer: "finger" | "mouse"): void {
  const { matchMedia } = globalThis;
  const holds = `(pointer: ${pointer === "finger" ? "coarse" : "fine"})`;

  vi.stubGlobal("matchMedia", (query: string) =>
    Object.defineProperty(matchMedia(query), "matches", { value: query === holds }),
  );
}
