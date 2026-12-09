import type { Appearance } from "#appearance";
import type { AppearanceStoreOptions } from "#appearance-store";
import { createAppearanceStore } from "#appearance-store";
import { DEFAULT_COLOR_SCHEME, STORAGE_KEY } from "#constants";
import { createMockMediaQueryList, mockMatchMedia } from "#tests/unit/support/mocks";

function optionsWith(overrides: Partial<AppearanceStoreOptions> = {}): AppearanceStoreOptions {
  return {
    disableTransition: false,
    fallback: "automatic",
    storage: { key: STORAGE_KEY, type: "local-storage" },
    ...overrides,
  };
}

function deferred(): { promise: Promise<void>; resolve: () => void; reject: (error: unknown) => void } {
  let resolve: () => void = () => {};
  let reject: (error: unknown) => void = () => {};
  const promise = new Promise<void>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });

  return { promise, reject, resolve };
}

describe("createAppearanceStore", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = "";
    mockMatchMedia((query) => createMockMediaQueryList(false, query));
  });

  test("serves what the server rendered as the server snapshot, whatever the client reads", () => {
    window.localStorage.setItem(STORAGE_KEY, "light");

    const store = createAppearanceStore(optionsWith());

    expect(store.getServerSnapshot()).toMatchObject({ appearance: "automatic", colorScheme: DEFAULT_COLOR_SCHEME });
    expect(store.getSnapshot()).toMatchObject({ appearance: "light", colorScheme: "light" });
    expect(store.getServerSnapshot()).toBe(store.getServerSnapshot());
  });

  test("keeps the same snapshot until the state changes", async () => {
    const store = createAppearanceStore(optionsWith());
    const first = store.getSnapshot();

    expect(store.getSnapshot()).toBe(first);

    await first.setAppearance("automatic");

    expect(store.getSnapshot()).toBe(first);
  });

  test("notifies subscribers and applies the color scheme to <html> on a change", async () => {
    const store = createAppearanceStore(optionsWith());
    const onChange = vi.fn();

    store.subscribe(onChange);
    await store.getSnapshot().setAppearance("dark");

    expect(onChange).toHaveBeenCalled();
    expect(document.documentElement).toHaveClass("dark");
    expect(document.documentElement.dataset.appearance).toBe("dark");
  });

  test("returns to the committed preference while another choice is still persisting", async () => {
    const pending = deferred();
    const persistAppearance = vi.fn((value: Appearance) => (value === "dark" ? pending.promise : Promise.resolve()));
    const store = createAppearanceStore(optionsWith({ fallback: "light", persistAppearance }));

    const darkChoice = store.getSnapshot().setAppearance("dark");

    expect(store.getSnapshot()).toMatchObject({ appearance: "dark", isPending: true });

    await store.getSnapshot().setAppearance("light");
    pending.resolve();
    await darkChoice;

    expect(store.getSnapshot()).toMatchObject({ appearance: "light", isPending: false });
    expect(persistAppearance).toHaveBeenLastCalledWith("light");
  });

  test("reverts the optimistic choice and reports the error when persisting fails", async () => {
    const error = new Error("offline");
    const onPersistError = vi.fn();
    const store = createAppearanceStore(
      optionsWith({ fallback: "light", onPersistError, persistAppearance: () => Promise.reject(error) }),
    );

    await store.getSnapshot().setAppearance("dark");

    expect(store.getSnapshot()).toMatchObject({ appearance: "light", isPending: false });
    expect(onPersistError).toHaveBeenCalledWith(error, "dark");
  });

  test("stops following other tabs once disconnected", () => {
    const store = createAppearanceStore(optionsWith());
    const disconnect = store.connect();

    disconnect();

    const event = new Event("storage");

    Object.defineProperties(event, { key: { value: STORAGE_KEY }, newValue: { value: "dark" } });
    window.dispatchEvent(event);

    expect(store.getSnapshot().appearance).toBe("automatic");
  });
});
