/**
 * The page a framed demo runs in: one bare document for the whole site, which reads the demo's name from its query.
 */
export const DEMO_FRAME_PATH = "/demo-frame";

/**
 * Whether a path is the demo page's.
 */
export function isDemoFramePath(pathname: string): boolean {
  return pathname.replace(/\/$/, "") === DEMO_FRAME_PATH;
}

/**
 * The address a framed demo's preview points its frame at.
 */
export function demoFrameUrl(name: string): string {
  return `${DEMO_FRAME_PATH}?name=${encodeURIComponent(name)}`;
}

/**
 * The demo a frame's query names, if it names one.
 */
export function demoFrameName(search: string): string | undefined {
  return new URLSearchParams(search).get("name") ?? undefined;
}
