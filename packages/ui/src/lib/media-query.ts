/** Matches for people who ask their system for less motion. */
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Evaluates a media query, or returns `undefined` where the runtime has no `matchMedia`, as on a server. */
function evaluateMediaQuery(query: string): MediaQueryList | undefined {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(query)
    : undefined;
}

export { evaluateMediaQuery, REDUCED_MOTION_QUERY };
