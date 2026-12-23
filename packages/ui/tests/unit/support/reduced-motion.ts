/** Answers every media query with `false` but the one for less motion; `vi.unstubAllGlobals()` undoes it. */
function stubReducedMotion(isReduced: boolean): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    addEventListener: vi.fn(),
    matches: isReduced && query === "(prefers-reduced-motion: reduce)",
    removeEventListener: vi.fn(),
  }));
}

export { stubReducedMotion };
