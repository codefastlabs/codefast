/**
 * Waits a number of milliseconds.
 *
 * @since 0.0.4
 */
export function pause(durationMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, durationMs);
  });
}
