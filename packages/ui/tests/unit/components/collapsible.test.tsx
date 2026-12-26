import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import type { ComponentProps, JSX } from "react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "#components/collapsible";

type TriggerProps = ComponentProps<typeof CollapsibleTrigger>;

const getButton = () => screen.getByRole("button", { name: "Output" });
const getControlled = () => document.getElementById(getButton().getAttribute("aria-controls") ?? "");

describe("the button of a collapsible", () => {
  function renderCollapsible(content: JSX.Element | null, trigger: TriggerProps = {}) {
    const draw = (next: JSX.Element | null): JSX.Element => (
      <Collapsible defaultOpen>
        <CollapsibleTrigger {...trigger}>Output</CollapsibleTrigger>
        {next}
      </Collapsible>
    );
    const { container, rerender } = render(draw(content));

    return { container, rerender: (next: JSX.Element | null) => rerender(draw(next)) };
  }

  test.each([
    ["none of its own", <CollapsibleContent key="none">Text</CollapsibleContent>],
    [
      "one of its own",
      <CollapsibleContent id="output" key="own">
        Text
      </CollapsibleContent>,
    ],
    [
      "one on the element it is drawn as",
      <CollapsibleContent asChild key="child">
        <section id="output">Text</section>
      </CollapsibleContent>,
    ],
  ] as const)("points at the content, whose id is %s", async (_, content) => {
    const { container } = renderCollapsible(content);

    expect(getControlled()).toBe(screen.getByText("Text"));
    expect((await axe(container)).violations).toEqual([]);
  });

  test("points at it when it is opened again", async () => {
    const user = userEvent.setup();

    renderCollapsible(<CollapsibleContent id="output">Text</CollapsibleContent>);
    await user.click(getButton());
    await user.click(getButton());

    expect(getControlled()).toBe(screen.getByText("Text"));
  });

  test("follows an id that changes, and a content that gives way to another", () => {
    const { rerender } = renderCollapsible(<CollapsibleContent id="draft">Text</CollapsibleContent>);

    rerender(<CollapsibleContent id="saved">Text</CollapsibleContent>);

    expect(getButton()).toHaveAttribute("aria-controls", "saved");

    rerender(null);
    rerender(<CollapsibleContent>Text</CollapsibleContent>);

    expect(getControlled()).toBe(screen.getByText("Text"));
  });

  test("keeps what the app says it controls", () => {
    renderCollapsible(<CollapsibleContent id="output">Text</CollapsibleContent>, { "aria-controls": "log" });

    expect(getButton()).toHaveAttribute("aria-controls", "log");
  });

  test("points at its own content, not at that of a collapsible inside it", () => {
    renderCollapsible(
      <CollapsibleContent id="output">
        <Collapsible defaultOpen>
          <CollapsibleTrigger>Details</CollapsibleTrigger>
          <CollapsibleContent id="details">More</CollapsibleContent>
        </Collapsible>
      </CollapsibleContent>,
    );

    expect(getButton()).toHaveAttribute("aria-controls", "output");
    expect(screen.getByRole("button", { name: "Details" })).toHaveAttribute("aria-controls", "details");
  });
});
