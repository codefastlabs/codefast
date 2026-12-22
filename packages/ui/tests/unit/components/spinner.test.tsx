import { render } from "@testing-library/react";

import { Spinner } from "#components/spinner";

describe("spinner", () => {
  test("carries its slot on the element className styles", () => {
    const { container } = render(<Spinner className="size-6" />);

    expect(container.querySelector('[data-slot="spinner"]')).toHaveClass("size-6");
  });
});
