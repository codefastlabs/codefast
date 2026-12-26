import { render } from "@testing-library/react";

import { Badge } from "#components/badge";
import { Spinner } from "#components/spinner";
import { addStylesheet } from "#tests/unit/support/stylesheet";

describe("badge", () => {
  beforeAll(addStylesheet);

  test("draws a spinner as large as an icon", () => {
    const { container } = render(
      <Badge>
        <svg />
        <Spinner />
        Syncing
      </Badge>,
    );
    const [icon, spinner] = [...container.querySelectorAll('svg, [data-slot="spinner"]')].map((element) => {
      const { height, width } = getComputedStyle(element);

      return { height, width };
    });

    expect(icon).toEqual({ height: "12px", width: "12px" });
    expect(spinner).toEqual(icon);
  });
});
