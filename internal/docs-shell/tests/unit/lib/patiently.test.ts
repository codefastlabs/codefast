import { patiently } from "#lib/patiently";

const CUT = new TypeError("Failed to fetch");

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("patiently", () => {
  it("asks again, each time after a longer pause, and gives what came", async () => {
    const load = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(CUT)
      .mockRejectedValueOnce(CUT)
      .mockResolvedValue("module");
    const given = patiently(load);

    await vi.advanceTimersByTimeAsync(999);
    expect(load).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(load).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(3999);
    expect(load).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(1);
    await expect(given).resolves.toBe("module");
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("stops asking after a few times, and never rejects", async () => {
    const load = vi.fn(() => Promise.reject(CUT));
    const settled = vi.fn();

    patiently(load).then(settled, settled);
    await vi.advanceTimersByTimeAsync(3_600_000);

    expect(load).toHaveBeenCalledTimes(4);
    expect(settled).not.toHaveBeenCalled();
  });

  it("asks once on the server and rejects, so a build fails", async () => {
    const load = vi.fn(() => Promise.reject(CUT));

    vi.stubGlobal("window", undefined);

    await expect(patiently(load)).rejects.toBe(CUT);
    expect(load).toHaveBeenCalledTimes(1);
  });
});
