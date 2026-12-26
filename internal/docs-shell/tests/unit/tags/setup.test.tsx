import { cleanup, screen } from "@testing-library/react";

import { Setup } from "#tags/setup";
import { UI_SITE, renderInSite } from "#tests/unit/support/site";

afterEach(() => {
  cleanup();
});

describe("Setup", () => {
  it("imports Tailwind, a theme the package ships and the preset, then a component", () => {
    renderInSite(<Setup />);

    const steps = screen.getAllByRole("listitem").map((step) => step.textContent);

    expect(steps[0]).toContain('@import "@codefast/ui/css/themes/sky.css";');
    expect(steps[0]).toContain('@import "@codefast/ui/css/preset.css";');
    expect(steps[1]).toContain('import { Button } from "@codefast/ui/button";');
  });

  it("renders nothing for a site whose package ships no themes", () => {
    renderInSite(<Setup />, { config: { ...UI_SITE, id: "di" } });

    expect(screen.queryByRole("list")).toBeNull();
  });
});
