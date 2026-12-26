import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";

import { Avatar, AvatarBadge, AvatarFallback } from "#components/avatar";
import { Bubble, BubbleContent } from "#components/bubble";
import { Button } from "#components/button";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "#components/message";
import { addStylesheet } from "#tests/unit/support/stylesheet";

describe("message", () => {
  describe("Message component", () => {
    test("exposes the message data-slot and defaults to start alignment", () => {
      render(<Message data-testid="message" />);

      const message = screen.getByTestId("message");

      expect(message).toHaveAttribute("data-slot", "message");
      expect(message).toHaveAttribute("data-align", "start");
    });

    test("reverses the row when aligned to the end", () => {
      render(<Message align="end" data-testid="message" />);

      const message = screen.getByTestId("message");

      expect(message).toHaveAttribute("data-align", "end");
      expect(message).toHaveClass("data-[align=end]:flex-row-reverse");
    });

    test("merges a custom className", () => {
      render(<Message className="custom-class" data-testid="message" />);
      expect(screen.getByTestId("message")).toHaveClass("custom-class");
    });
  });

  describe("sub-components", () => {
    test.each([
      ["message-group", MessageGroup],
      ["message-avatar", MessageAvatar],
      ["message-content", MessageContent],
      ["message-header", MessageHeader],
      ["message-footer", MessageFooter],
    ])("%s exposes its data-slot", (slot, Component) => {
      render(<Component data-testid="part" />);
      expect(screen.getByTestId("part")).toHaveAttribute("data-slot", slot);
    });
  });

  describe("with other parts in it", () => {
    beforeAll(addStylesheet);

    test.each([
      ["level with the text of a muted bubble", "muted", "12px"],
      ["at the edge, like the text of a ghost bubble", "ghost", "0px"],
    ] as const)("starts the header and the footer %s, next to a ghost button", (_, variant, indent) => {
      render(
        <Message>
          <MessageContent>
            <MessageHeader data-testid="header">Ada</MessageHeader>
            <Bubble variant={variant}>
              <BubbleContent>Hello there</BubbleContent>
            </Bubble>
            <MessageFooter data-testid="footer">
              <Button variant="ghost">Copy</Button>
            </MessageFooter>
          </MessageContent>
        </Message>,
      );

      expect(getComputedStyle(screen.getByTestId("header")).paddingInlineStart).toBe(indent);
      expect(getComputedStyle(screen.getByTestId("footer")).paddingInlineStart).toBe(indent);
    });

    test.each([
      ["as wide as the avatar in it", <Avatar key="avatar" size="sm" />, "0px"],
      ["at least as wide as an avatar around a bare letter", "A", "32px"],
    ])("draws a place for the avatar %s", (_, children, minWidth) => {
      render(<MessageAvatar data-testid="part">{children}</MessageAvatar>);

      expect(getComputedStyle(screen.getByTestId("part")).minWidth).toBe(minWidth);
    });

    test("leaves the badge of an avatar whole", () => {
      render(
        <MessageAvatar data-testid="part">
          <Avatar>
            <AvatarFallback>AL</AvatarFallback>
            <AvatarBadge />
          </Avatar>
        </MessageAvatar>,
      );

      expect(getComputedStyle(screen.getByTestId("part")).overflow).toBe("visible");
    });

    test("cuts a bare picture to its own round shape", () => {
      render(
        <MessageAvatar data-testid="part">
          <img alt="" src="/ada.png" />
        </MessageAvatar>,
      );

      expect(getComputedStyle(screen.getByTestId("part")).overflow).toBe("hidden");
    });
  });

  describe("Accessibility", () => {
    test("has no accessibility violations", async () => {
      const { container } = render(
        <MessageGroup>
          <Message>
            <MessageAvatar />
            <MessageContent>
              <MessageHeader>Ada</MessageHeader>
              <p>Hello there</p>
              <MessageFooter>Delivered</MessageFooter>
            </MessageContent>
          </Message>
        </MessageGroup>,
      );

      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
