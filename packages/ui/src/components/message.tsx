import type { ComponentProps, JSX } from "react";

import { cn } from "#lib/utils";

// ── Component: MessageGroup ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * Vertical stack of related messages.
 *
 * @since 0.5.0-canary.3
 */
type MessageGroupProps = ComponentProps<"div">;

/**
 * @since 0.5.0-canary.3
 */
function MessageGroup({ className, ...props }: MessageGroupProps): JSX.Element {
  return <div className={cn("flex min-w-0 flex-col gap-2", className)} data-slot="message-group" {...props} />;
}

// ── Component: Message ───────────────────────────────────────────────────────────────────────────────────────────────

/**
 * A single message row. `align="end"` mirrors the row for the current author.
 *
 * @since 0.5.0-canary.3
 */
interface MessageProps extends ComponentProps<"div"> {
  /**
   * The side of the conversation the message is on: `end` for the reader's own.
   *
   * @defaultValue `"start"`
   */
  align?: "start" | "end";
}

/**
 * @since 0.5.0-canary.3
 */
function Message({ align = "start", className, ...props }: MessageProps): JSX.Element {
  return (
    <div
      className={cn(
        "group/message relative flex w-full min-w-0 gap-2 text-sm data-[align=end]:flex-row-reverse",
        className,
      )}
      data-align={align}
      data-slot="message"
      {...props}
    />
  );
}

// ── Component: MessageAvatar ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * Author avatar; lifts above the footer when a message footer is present.
 *
 * @since 0.5.0-canary.3
 */
type MessageAvatarProps = ComponentProps<"div">;

/**
 * @since 0.5.0-canary.3
 */
function MessageAvatar({ className, ...props }: MessageAvatarProps): JSX.Element {
  return (
    <div
      // An `Avatar` is round by itself, has its own size, and its badge stands out of the circle; a bare picture needs the
      // room and the cut. The room goes through a variable, which leaves a caller's own `min-w-*` in charge.
      className={cn(
        "flex w-fit min-w-(--message-avatar-room) shrink-0 items-center justify-center self-end rounded-full bg-muted [--message-avatar-room:--spacing(8)] not-has-data-[slot=avatar]:overflow-hidden group-has-data-[slot=message-footer]/message:-translate-y-8 has-data-[slot=avatar]:[--message-avatar-room:0px]",
        className,
      )}
      data-slot="message-avatar"
      {...props}
    />
  );
}

// ── Component: MessageContent ────────────────────────────────────────────────────────────────────────────────────────

/**
 * Column holding the message bubbles and metadata.
 *
 * @since 0.5.0-canary.3
 */
type MessageContentProps = ComponentProps<"div">;

/**
 * @since 0.5.0-canary.3
 */
function MessageContent({ className, ...props }: MessageContentProps): JSX.Element {
  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-col gap-2.5 wrap-break-word group-data-[align=end]/message:*:data-slot:self-end",
        className,
      )}
      data-slot="message-content"
      {...props}
    />
  );
}

// ── Component: MessageHeader ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * Metadata above the bubbles (author, timestamp).
 *
 * @since 0.5.0-canary.3
 */
type MessageHeaderProps = ComponentProps<"div">;

/**
 * @since 0.5.0-canary.3
 */
function MessageHeader({ className, ...props }: MessageHeaderProps): JSX.Element {
  return (
    <div
      className={cn(
        "flex max-w-full min-w-0 items-center px-3 text-xs font-medium text-muted-foreground group-has-[[data-slot=bubble][data-variant=ghost]]/message:px-0",
        className,
      )}
      data-slot="message-header"
      {...props}
    />
  );
}

// ── Component: MessageFooter ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * Metadata below the bubbles (status, reactions); aligns with the row.
 *
 * @since 0.5.0-canary.3
 */
type MessageFooterProps = ComponentProps<"div">;

/**
 * @since 0.5.0-canary.3
 */
function MessageFooter({ className, ...props }: MessageFooterProps): JSX.Element {
  return (
    <div
      className={cn(
        "flex max-w-full min-w-0 items-center px-3 text-xs font-medium text-muted-foreground group-has-[[data-slot=bubble][data-variant=ghost]]/message:px-0 group-data-[align=end]/message:justify-end",
        className,
      )}
      data-slot="message-footer"
      {...props}
    />
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Message, MessageAvatar, MessageContent, MessageFooter, MessageGroup, MessageHeader };
export type {
  MessageAvatarProps,
  MessageContentProps,
  MessageFooterProps,
  MessageGroupProps,
  MessageHeaderProps,
  MessageProps,
};
