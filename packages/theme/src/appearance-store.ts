import type { Appearance, AppearanceState, ColorScheme } from "#appearance";
import { isAppearance } from "#appearance";
import type { AppearanceStorage } from "#appearance-storage";
import { readAppearanceCookie, readStoredAppearance, writeStoredAppearance } from "#appearance-storage";
import { getSystemColorScheme } from "#color-scheme";
import { DEFAULT_COLOR_SCHEME, MEDIA, SYNC_CHANNEL } from "#constants";
import { applyColorScheme, suppressTransitions } from "#dom";

// ── Types ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * A subscription to the appearance state, shaped for `useSyncExternalStore`: the value `AppearanceContext` carries.
 *
 * @remarks A provider keeps one store for its life, so the context never changes and a change re-renders only the
 * consumers, never a Suspense boundary still dehydrated beneath them, which React would client-render without its HTML.
 *
 * @since 0.13.0
 */
export type AppearanceStore = {
  /** Registers a listener for state changes and returns its removal. */
  readonly subscribe: (onChange: () => void) => () => void;
  /** The current state; the same object until the state changes. */
  readonly getSnapshot: () => AppearanceState;
  /** The state the server rendered, which hydration must reproduce; the same object for the store's life. */
  readonly getServerSnapshot: () => AppearanceState;
};

/**
 * What the provider passes to its store on creation and after every render.
 * @internal
 *
 * @since 0.13.0
 */
export type AppearanceStoreOptions = {
  readonly disableTransition: boolean;
  readonly fallback: Appearance;
  readonly nonce?: string | undefined;
  readonly onPersistError?: ((error: unknown, attemptedAppearance: Appearance) => void) | undefined;
  readonly persistAppearance?: ((value: Appearance) => Promise<void>) | undefined;
  readonly storage: AppearanceStorage;
};

/**
 * The provider's handle on its store: the public {@link AppearanceStore} plus what only the provider calls.
 * @internal
 *
 * @since 0.13.0
 */
export type AppearanceStoreController = AppearanceStore & {
  /** Replaces the options a later `setAppearance` or connection reads. */
  readonly configure: (options: AppearanceStoreOptions) => void;
  /**
   * Applies the state to `<html>` and starts following the OS scheme, other tabs and the shared cookie.
   *
   * @returns The disconnect function.
   */
  readonly connect: () => () => void;
};

type ClientState = {
  committed: Appearance;
  pending: Appearance | null;
  system: ColorScheme;
};

// ── Helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────────

function resolve(appearance: Appearance, system: ColorScheme): ColorScheme {
  return appearance === "automatic" ? system : appearance;
}

function createAppearanceChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === "undefined") {
    return null;
  }

  try {
    return new BroadcastChannel(SYNC_CHANNEL);
  } catch {
    return null;
  }
}

function reportPersistError(options: AppearanceStoreOptions, error: unknown, value: Appearance): void {
  if (!options.onPersistError) {
    console.error("Failed to set appearance:", error);

    return;
  }

  try {
    options.onPersistError(error, value);
  } catch (callbackError) {
    console.error("Failed to handle appearance persist error:", callbackError);
  }
}

// ── Store ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Creates the store behind one `AppearanceProvider`: the server snapshot is what the server rendered, and the client
 * state is read lazily from the storage the pre-paint script read, so it matches what that script applied to `<html>`.
 * @internal
 *
 * @since 0.13.0
 */
export function createAppearanceStore(initialOptions: AppearanceStoreOptions): AppearanceStoreController {
  let options = initialOptions;
  let state: ClientState | null = null;
  let snapshot: AppearanceState | null = null;
  // Last-write-wins: only the latest `setAppearance` call commits or reverts.
  let intent: Appearance | null = null;
  // The cookie value last seen or written; `undefined` until the cookie listeners start.
  let lastSeenCookie: string | null | undefined;
  let channel: BroadcastChannel | null = null;
  const listeners = new Set<() => void>();

  const setAppearance = async (value: Appearance): Promise<void> => {
    const current = ensureState();

    if (value === (current.pending ?? current.committed)) {
      return;
    }

    intent = value;

    const enableTransitions = options.disableTransition ? suppressTransitions(options.nonce) : null;

    update({ pending: value });
    enableTransitions?.();

    const settledOptions = options;

    try {
      await persist(value);

      if (intent === value) {
        update({ committed: value, pending: null });
        channel?.postMessage(value);
      }
    } catch (error) {
      if (intent === value) {
        update({ pending: null });
      }

      reportPersistError(settledOptions, error, value);
    }
  };

  const serverSnapshot: AppearanceState = {
    appearance: initialOptions.fallback,
    colorScheme: resolve(initialOptions.fallback, DEFAULT_COLOR_SCHEME),
    isPending: false,
    setAppearance,
  };

  function ensureState(): ClientState {
    state ??= {
      committed: readStoredAppearance(options.storage) ?? options.fallback,
      pending: null,
      system: getSystemColorScheme(),
    };

    return state;
  }

  function toSnapshot(current: ClientState): AppearanceState {
    const appearance = current.pending ?? current.committed;

    return {
      appearance,
      colorScheme: resolve(appearance, current.system),
      isPending: current.pending !== null,
      setAppearance,
    };
  }

  function getSnapshot(): AppearanceState {
    snapshot ??= toSnapshot(ensureState());

    return snapshot;
  }

  function applyToDocument(next: AppearanceState): void {
    applyColorScheme(next.colorScheme);
    globalThis.document.documentElement.dataset.appearance = next.appearance;
  }

  function update(patch: Partial<ClientState>): void {
    const previous = getSnapshot();

    state = { ...ensureState(), ...patch };

    const next = toSnapshot(state);

    if (
      next.appearance === previous.appearance &&
      next.colorScheme === previous.colorScheme &&
      next.isPending === previous.isPending
    ) {
      return;
    }

    snapshot = next;

    if (next.colorScheme !== previous.colorScheme) {
      applyColorScheme(next.colorScheme);
    }

    if (next.appearance !== previous.appearance) {
      globalThis.document.documentElement.dataset.appearance = next.appearance;
    }

    for (const listener of listeners) {
      listener();
    }
  }

  async function persist(value: Appearance): Promise<void> {
    if (options.persistAppearance) {
      await options.persistAppearance(value);

      return;
    }

    const { storage } = options;

    writeStoredAppearance(storage, value);

    if (storage.type === "cookie") {
      lastSeenCookie = readAppearanceCookie(storage.name);
    }
  }

  /* A change made elsewhere — another tab, another subdomain — becomes the committed preference; a choice still being
   * persisted here keeps showing until it settles. */
  function receive(next: unknown): void {
    if (isAppearance(next) && next !== ensureState().committed) {
      update({ committed: next });
    }
  }

  function connect(): () => void {
    const { window } = globalThis;
    const { storage } = options;
    const cleanups: Array<() => void> = [];

    ensureState();
    update({ system: getSystemColorScheme() });
    applyToDocument(getSnapshot());

    const mediaQuery = window.matchMedia(MEDIA);
    const handleSystemChange = (): void => {
      update({ system: getSystemColorScheme() });
    };

    mediaQuery.addEventListener("change", handleSystemChange);
    cleanups.push(() => {
      mediaQuery.removeEventListener("change", handleSystemChange);
    });

    const ownChannel = createAppearanceChannel();

    if (ownChannel) {
      const handleMessage = (event: MessageEvent): void => {
        receive(event.data);
      };

      channel = ownChannel;
      ownChannel.addEventListener("message", handleMessage);
      cleanups.push(() => {
        // React disconnects before it connects again, so this connection still owns the shared slot.
        channel = null;
        ownChannel.removeEventListener("message", handleMessage);
        ownChannel.close();
      });
    }

    if (storage.type === "local-storage") {
      // The `storage` event fires in other tabs of this origin when the key changes.
      const handleStorage = (event: StorageEvent): void => {
        if (event.key === storage.key) {
          receive(event.newValue);
        }
      };

      window.addEventListener("storage", handleStorage);
      cleanups.push(() => {
        window.removeEventListener("storage", handleStorage);
      });
    } else {
      cleanups.push(followCookie(storage.name));
    }

    return () => {
      for (const cleanup of cleanups) {
        cleanup();
      }
    };
  }

  /* Cross-subdomain sync: BroadcastChannel and `storage` stop at the origin, so a tab re-reads the shared cookie. It acts
   * only on a value it has not seen: a re-read of an unchanged cookie, or of one this store never writes because
   * `persistAppearance` replaces the writer, must not override the committed choice. */
  function followCookie(name: string): () => void {
    const { window } = globalThis;
    const { document } = window;

    lastSeenCookie = readAppearanceCookie(name);

    const handleExternalChange = (): void => {
      const raw = readAppearanceCookie(name);

      if (raw === lastSeenCookie) {
        return;
      }

      lastSeenCookie = raw;

      // A cookie removed while the page is open was removed for `automatic`; a malformed one is ignored.
      receive(raw ?? "automatic");
    };

    const handleVisibilityChange = (): void => {
      if (document.visibilityState === "visible") {
        handleExternalChange();
      }
    };

    const handleCookieChange = (event: CookieChangeEvent): void => {
      if ([...event.changed, ...event.deleted].some((cookie) => cookie.name === name)) {
        handleExternalChange();
      }
    };

    const cookieStore = "cookieStore" in window ? window.cookieStore : undefined;

    document.addEventListener("visibilitychange", handleVisibilityChange);
    cookieStore?.addEventListener("change", handleCookieChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      cookieStore?.removeEventListener("change", handleCookieChange);
    };
  }

  return {
    configure: (nextOptions) => {
      options = nextOptions;
    },
    connect,
    getServerSnapshot: () => serverSnapshot,
    getSnapshot,
    subscribe: (onChange) => {
      listeners.add(onChange);

      return () => {
        listeners.delete(onChange);
      };
    },
  };
}
