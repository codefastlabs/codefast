/** How long the browser leaves what did not come before it asks again, each time longer. */
const PAUSES_MS: ReadonlyArray<number> = [1000, 4000, 16_000];

/**
 * Loads what a page cannot be drawn without, and asks for it again a few times where it does not come.
 *
 * @remarks
 * In the browser the promise never rejects: after the last try it stays pending. A render that waits for it leaves the
 * page as the server drew it, where one that throws takes that page away. On the server there is nothing to keep, so it
 * asks once and rejects, and the build fails.
 *
 * @since 0.0.4
 */
export async function patiently<Value>(load: () => Promise<Value>): Promise<Value> {
  if (typeof window === "undefined") {
    return load();
  }

  for (let failures = 0; ; failures += 1) {
    try {
      return await load();
    } catch (error) {
      console.error(error);

      const pauseMs = PAUSES_MS[failures];

      await new Promise<void>((resolve) => {
        if (pauseMs !== undefined) {
          setTimeout(resolve, pauseMs);
        }
      });
    }
  }
}
