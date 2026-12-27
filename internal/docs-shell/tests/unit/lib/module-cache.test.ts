import { moduleCache } from "#lib/module-cache";

describe("moduleCache", () => {
  it("starts each chunk once, and marks its promise so that React reads it without waiting", async () => {
    const load = vi.fn(() => Promise.resolve({ default: "page" }));
    const chunk = moduleCache({ intro: load }, "docs page");
    const promise = chunk("intro");

    expect(promise).toMatchObject({ status: "pending" });
    expect(chunk("intro")).toBe(promise);
    expect(load).toHaveBeenCalledTimes(1);

    await promise;

    expect(promise).toMatchObject({ status: "fulfilled", value: { default: "page" } });
  });

  it("names what it does not hold", () => {
    expect(() => moduleCache({}, "demo")("nope-demo")).toThrow('No demo "nope-demo"');
  });
});
