/**
 * The page a framed demo runs in: one bare document for the whole site, which reads the demo's name from its query.
 *
 * @since 0.0.1
 */
export const DEMO_FRAME_PATH = "/demo-frame";

/**
 * Whether a path is the demo page's.
 *
 * @since 0.0.1
 */
export function isDemoFramePath(pathname: string): boolean {
  return pathname.replace(/\/$/, "") === DEMO_FRAME_PATH;
}

/**
 * The address a framed demo's preview points its frame at.
 *
 * @since 0.0.1
 */
export function demoFrameUrl(name: string): string {
  return `${DEMO_FRAME_PATH}?name=${encodeURIComponent(name)}`;
}

/**
 * The demo a frame's query names, if it names one.
 *
 * @since 0.0.1
 */
export function demoFrameName(search: string): string | undefined {
  return new URLSearchParams(search).get("name") ?? undefined;
}
