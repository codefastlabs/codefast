import { render } from "@testing-library/react";
import { createRef } from "react";

import { composeRefs, mergeProps } from "#lib/use-render";

describe("composeRefs", () => {
  test("gives the element to every ref, and none of them when there is no ref", () => {
    const object = createRef<HTMLDivElement>();
    const callback = vi.fn();
    const { container } = render(<div ref={composeRefs(object, undefined, callback)} />);

    expect(object.current).toBe(container.firstChild);
    expect(callback).toHaveBeenCalledWith(container.firstChild);
    expect(composeRefs(undefined, undefined)).toBeUndefined();
  });

  test("runs the cleanup a ref returns, and calls only the others with null", () => {
    const cleanUp = vi.fn();
    const withCleanup = vi.fn(() => cleanUp);
    const plain = vi.fn();
    const { unmount } = render(<div ref={composeRefs(withCleanup, plain)} />);

    unmount();

    expect(cleanUp).toHaveBeenCalledTimes(1);
    expect(withCleanup).not.toHaveBeenCalledWith(null);
    expect(plain).toHaveBeenLastCalledWith(null);
  });
});

describe("mergeProps", () => {
  test("runs the later handler first, which stops the earlier one with preventDefault", () => {
    const own = vi.fn();
    const { container } = render(
      <>
        <button type="button" {...mergeProps<"button">({ onClick: own }, { onClick: vi.fn() })} />
        <button
          type="button"
          {...mergeProps<"button">(
            { onClick: own },
            {
              onClick: (event) => {
                event.preventDefault();
              },
            },
          )}
        />
      </>,
    );

    for (const button of container.querySelectorAll("button")) {
      button.click();
    }

    expect(own).toHaveBeenCalledTimes(1);
  });
});
