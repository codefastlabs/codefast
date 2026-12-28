import { moduleCache } from "#lib/module-cache";

interface Page {
  readonly default: string;
}

const PAGE: Page = { default: "page" };
const CUT = new TypeError("Failed to fetch");

/** The module of a page whose script does not come the first time it is asked for. */
function lateModule() {
  const start = vi.fn<() => Promise<Page>>().mockRejectedValueOnce(CUT).mockResolvedValue(PAGE);

  return { module: moduleCache({ intro: start }, "docs page")("intro"), start };
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("moduleCache", () => {
  it("asks for a module once, however many loaders and renders want it", async () => {
    const start = vi.fn(() => Promise.resolve(PAGE));
    const find = moduleCache({ intro: start }, "docs page");
    const arrival = find("intro").arrival();

    expect(find("intro").arrival()).toBe(arrival);
    await expect(arrival).resolves.toBe(PAGE);
    await expect(find("intro").load()).resolves.toBe(PAGE);
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("marks the promise of a module that has come, so that React reads it without waiting", async () => {
    const { arrival, load } = moduleCache({ intro: () => Promise.resolve(PAGE) }, "docs page")("intro");

    await load();

    expect(arrival()).toMatchObject({ status: "fulfilled", value: PAGE });
  });

  it("tells a loader that the script did not come, and asks for it again at the next call", async () => {
    const { module, start } = lateModule();

    await expect(module.load()).rejects.toMatchObject({
      cause: CUT,
      message: 'The docs page "intro" did not load',
      name: "ModuleLoadError",
    });
    await expect(module.load()).resolves.toBe(PAGE);
    expect(start).toHaveBeenCalledTimes(2);
  });

  it("lets a render wait through a failure, with the promise it already holds", async () => {
    vi.useFakeTimers();
    const { module, start } = lateModule();
    const arrival = module.arrival();
    const settled = vi.fn();

    arrival.then(settled, settled);
    await vi.advanceTimersByTimeAsync(0);
    expect(start).toHaveBeenCalledTimes(1);
    expect(settled).not.toHaveBeenCalled();
    expect(module.arrival()).toBe(arrival);

    await vi.advanceTimersByTimeAsync(1000);
    expect(settled.mock.calls).toEqual([[PAGE]]);
  });

  it("gives a waiting render what a loader brought in the meantime", async () => {
    vi.useFakeTimers();
    const { module } = lateModule();
    const arrival = module.arrival();

    await vi.advanceTimersByTimeAsync(0);
    await module.load();

    expect(arrival).toMatchObject({ status: "fulfilled", value: PAGE });
    await expect(arrival).resolves.toBe(PAGE);
  });

  it("fails a render on the server, where a page has nothing to fall back on", async () => {
    vi.stubGlobal("window", undefined);

    await expect(lateModule().module.arrival()).rejects.toThrow('The docs page "intro" did not load');
  });

  it("names what it does not hold", () => {
    expect(() => moduleCache({}, "demo")("nope-demo")).toThrow('No demo "nope-demo"');
  });
});
