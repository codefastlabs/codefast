import { render, screen } from "@testing-library/react";

import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "#components/breadcrumb";
import { addStylesheet } from "#tests/unit/support/stylesheet";

describe("breadcrumb", () => {
  beforeAll(addStylesheet);

  test("lets a name longer than the line break inside it", () => {
    render(
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbPage>quarterly_report.xlsx</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>,
    );

    // A step is a flex item: under `break-word` it stays as wide as its longest word.
    expect(getComputedStyle(screen.getByText("quarterly_report.xlsx")).overflowWrap).toBe("anywhere");
  });
});
