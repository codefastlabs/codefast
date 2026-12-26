import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "#components/avatar";
import { Button } from "#components/button";
import { HoverCard, HoverCardTrigger } from "#components/hover-card";
import { addStylesheet } from "#tests/unit/support/stylesheet";

describe("avatar", () => {
  test("keeps its own slot inside a group when a trigger composes onto it with asChild", () => {
    const { container } = render(
      <AvatarGroup>
        <Avatar>
          <AvatarFallback>A</AvatarFallback>
        </Avatar>
        <HoverCard>
          <HoverCardTrigger asChild>
            <Avatar>
              <AvatarFallback>B</AvatarFallback>
            </Avatar>
          </HoverCardTrigger>
        </HoverCard>
      </AvatarGroup>,
    );

    const slots = [...container.querySelectorAll<HTMLElement>("[data-slot]")].map((element) => element.dataset.slot);

    expect(slots).toStrictEqual(["avatar-group", "avatar", "avatar-fallback", "avatar", "avatar-fallback"]);
  });

  describe("in a group", () => {
    beforeAll(addStylesheet);

    function renderGroup(size: "default" | "sm" | "lg", others?: ReactNode) {
      render(
        <AvatarGroup>
          <Avatar data-testid="avatar" size={size}>
            <AvatarFallback>JR</AvatarFallback>
          </Avatar>
          {others}
          <AvatarGroupCount data-testid="count">+12</AvatarGroupCount>
        </AvatarGroup>,
      );
      const count = getComputedStyle(screen.getByTestId("count"));

      return {
        circle: count.width,
        overlap: getComputedStyle(screen.getByTestId("avatar")).marginInlineEnd,
        text: count.fontSize,
      };
    }

    test.each([
      ["sm", { circle: "24px", overlap: "-2px", text: "10px" }],
      ["default", { circle: "32px", overlap: "-4px", text: "14px" }],
      ["lg", { circle: "40px", overlap: "-8px", text: "14px" }],
    ] as const)("overlaps and counts at size %s so that the letters stay in sight", (size, expected) => {
      expect(renderGroup(size)).toEqual(expected);
    });

    test("lets a long count make its circle wider", () => {
      renderGroup("default");

      const { minWidth, paddingInlineEnd, paddingInlineStart } = getComputedStyle(screen.getByTestId("count"));

      expect(minWidth).toBe("fit-content");
      expect([paddingInlineStart, paddingInlineEnd]).toEqual(["4px", "4px"]);
    });

    test("takes its size from the avatars, not from a small button beside them", () => {
      expect(renderGroup("default", <Button size="sm">Invite</Button>)).toEqual({
        circle: "32px",
        overlap: "-4px",
        text: "14px",
      });
    });

    test.each(["sm", "default", "lg"] as const)("has a caller's own overlap at size %s", (size) => {
      const { container } = render(
        <AvatarGroup className="-space-x-3">
          <Avatar size={size} />
        </AvatarGroup>,
      );

      expect(
        [...container.querySelector('[data-slot="avatar-group"]')!.classList].filter((name) =>
          name.includes("space-x"),
        ),
      ).toEqual(["-space-x-3"]);
    });
  });
});
