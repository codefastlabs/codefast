import { answerTo } from "#visitor";

describe("a question to a page", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("is given up after a minute without an answer, and the error names it", async () => {
    await Promise.all([
      expect(answerTo("focusFaults", new Promise(() => {}))).rejects.toThrow("no answer to focusFaults in 60 seconds"),
      vi.advanceTimersByTimeAsync(60_000),
    ]);
  });

  it("leaves no timer behind once the page has answered", async () => {
    await expect(answerTo("focusFaults", Promise.resolve([]))).resolves.toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});
