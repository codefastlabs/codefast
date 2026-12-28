import { act, cleanup, renderHook } from "@testing-library/react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

import { createValueStore } from "#lib/value-store";

afterEach(cleanup);

describe("createValueStore", () => {
  it("hands every reader the value, and renders none again for the same one", () => {
    const store = createValueStore("a");
    let renders = 0;
    const first = renderHook(() => {
      renders += 1;

      return store.useValue();
    });
    const second = renderHook(() => store.useValue());

    act(() => {
      store.set("b");
    });

    expect([first.result.current, second.result.current, store.get()]).toEqual(["b", "b", "b"]);
    expect(renders).toBe(2);

    act(() => {
      store.set("b");
    });

    expect(renders).toBe(2);
  });

  it("follows what else changes it from its first reader to its last, and again for the next one", () => {
    const unfollow = vi.fn<() => void>();
    const follow = vi.fn<() => () => void>(() => unfollow);
    const store = createValueStore("a", follow);

    store.set("b");
    expect(follow).not.toHaveBeenCalled();

    const first = renderHook(() => store.useValue());
    const second = renderHook(() => store.useValue());

    first.unmount();
    expect([follow, unfollow].map(({ mock }) => mock.calls.length)).toEqual([1, 0]);

    second.unmount();
    expect([follow, unfollow].map(({ mock }) => mock.calls.length)).toEqual([1, 1]);

    renderHook(() => store.useValue());
    expect(follow).toHaveBeenCalledTimes(2);
  });

  it("renders on the server with the value it started with", () => {
    const store = createValueStore("a");

    store.set("b");

    expect(renderToString(createElement(() => store.useValue()))).toBe("a");
  });
});
