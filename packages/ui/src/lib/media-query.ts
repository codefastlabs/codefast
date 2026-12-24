/**
 * Matches for people who ask their system for less motion.
 *
 * @since 0.17.0
 */
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Evaluates a media query, or returns `undefined` where the runtime has no `matchMedia`, as on a server.
 *
 * @since 0.17.0
 */
function evaluateMediaQuery(query: string): MediaQueryList | undefined {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(query)
    : undefined;
}

export { evaluateMediaQuery, REDUCED_MOTION_QUERY };
