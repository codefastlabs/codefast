import type { Appearance, AppearanceState, AppearanceStore, ColorScheme } from "@codefast/theme";

/**
 * How long the sample save takes, so its pending state can be read.
 */
const SAVE_MS = 1200;

/**
 * An `AppearanceStore` over a pretend OS and a pretend save, for `useAppearance` to read: it follows the provider's
 * rules, optimistic and last-write-wins, but writes neither storage nor `<html>`, so this page keeps its own appearance.
 */
export interface SampleStore extends AppearanceStore {
  /** Whether the next save fails. */
  readonly setSaveFails: (fails: boolean) => void;
  readonly setSystem: (system: ColorScheme) => void;
}

/**
 * Creates the store. A save that fails reverts the choice and reaches `onPersistError`.
 */
export function createSampleStore(options: {
  readonly onPersistError: (attempted: Appearance, committed: Appearance) => void;
  readonly system: ColorScheme;
}): SampleStore {
  const listeners = new Set<() => void>();
  let committed: Appearance = "automatic";
  let pending: Appearance | undefined;
  let system = options.system;
  let saveFails = false;
  let latest = 0;

  const setAppearance = async (value: Appearance): Promise<void> => {
    if (value === (pending ?? committed)) {
      return;
    }

    latest += 1;

    const call = latest;

    pending = value;
    publish();

    try {
      await save(saveFails);

      if (call === latest) {
        committed = value;
        pending = undefined;
        publish();
      }
    } catch {
      if (call === latest) {
        pending = undefined;
        publish();
        options.onPersistError(value, committed);
      }
    }
  };

  const read = (): AppearanceState => {
    const appearance = pending ?? committed;

    return {
      appearance,
      colorScheme: appearance === "automatic" ? system : appearance,
      isPending: pending !== undefined,
      setAppearance,
    };
  };

  const serverSnapshot = read();
  let snapshot = serverSnapshot;

  function publish(): void {
    snapshot = read();

    for (const listener of listeners) {
      listener();
    }
  }

  return {
    getServerSnapshot: () => serverSnapshot,
    getSnapshot: () => snapshot,
    setSaveFails: (fails) => {
      saveFails = fails;
    },
    setSystem: (next) => {
      system = next;
      publish();
    },
    subscribe: (onChange) => {
      listeners.add(onChange);

      return () => {
        listeners.delete(onChange);
      };
    },
  };
}

/**
 * A save that takes a moment, then succeeds or fails.
 */
function save(fails: boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (fails) {
        reject(new Error("The sample save failed"));
      } else {
        resolve();
      }
    }, SAVE_MS);
  });
}
