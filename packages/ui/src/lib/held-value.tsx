// Only this file needs it, so a server component can still render the controls that use this.
"use client";

import { useComposedRefs } from "radix-ui/internal";
import * as Slot from "radix-ui/slot";
import type { JSX, ReactElement, Ref } from "react";

/** The events that a value can change in: those of a press, of a fill by the browser, and a reset. */
const NOTED_TYPES = ["change", "click", "keydown", "pointerdown", "pointermove", "pointerup", "reset"];

/** The noted events that were under way when the last of them came, each one inside those before it. */
let notedEvents: ReadonlyArray<Event> = [];

/** The resets that Radix may still have to answer. */
const recentResets = new Set<Event>();

function isUnderWay({ eventPhase }: Event): boolean {
  return eventPhase !== Event.NONE;
}

function noteEvent(event: Event): void {
  notedEvents = [...notedEvents.filter(isUnderWay), event];

  if (event.type === "reset") {
    const page = (event.target as Node).ownerDocument?.defaultView ?? window;

    recentResets.add(event);
    // Radix answers a reset that the app stops in a task of its page, which it sets between these two.
    page.setTimeout(() => page.setTimeout(() => recentResets.delete(event)));
  }
}

function followEvents(control: Element | null): void {
  // The `form` of a control can be outside its tree, as in a layer that is not on the page yet.
  for (const node of control ? [control.getRootNode(), control.ownerDocument] : []) {
    for (const type of NOTED_TYPES) {
      node.addEventListener(type, noteEvent, true);
    }
  }
}

/**
 * Whether a control changes because Radix answers a reset.
 *
 * @remarks
 * Radix does so as the event ends, or in a task of its own when the app stops it. A press has an event of its own.
 */
function isAnsweringReset(): boolean {
  // The browser knows of an event that is not noted, but does not name one in a shadow tree.
  const event = notedEvents.findLast(isUnderWay) ?? window.event;

  return event ? event.type === "reset" : recentResets.size > 0;
}

interface FollowsEventsProps {
  readonly children: ReactElement;
  readonly ref?: Ref<HTMLElement> | undefined;
}

/**
 * Follows the events for a {@link KeepsHeldValue} that has no element on the page, as around the root of a select.
 *
 * @since 0.20.0
 */
function FollowsEvents({ children, ref }: FollowsEventsProps): JSX.Element {
  const composedRef = useComposedRefs(ref, followEvents);

  return <Slot.Root ref={composedRef}>{children}</Slot.Root>;
}

interface KeepsHeldValueProps<Value> {
  /** The control, which gets the handler. */
  readonly children: ReactElement;
  readonly onCheckedChange?: ((checked: Value) => void) | undefined;
  readonly onValueChange?: ((value: Value) => void) | undefined;
  readonly ref?: Ref<HTMLElement> | undefined;
  /** What the app gives the control, or `undefined` when the control keeps a value of its own. */
  readonly value: unknown;
}

/**
 * Keeps a form reset from changing a value that the app holds.
 *
 * @remarks
 * Radix puts a control back after the app's own `onReset`, and would undo what the app has set there.
 *
 * @since 0.20.0
 */
function KeepsHeldValue<Value>({
  children,
  onCheckedChange,
  onValueChange,
  ref,
  value,
  ...props
}: KeepsHeldValueProps<Value>): JSX.Element {
  const composedRef = useComposedRefs(ref, followEvents);
  const exceptForReset = (onChange: (value: Value) => void) => (nextValue: Value) => {
    if (value === undefined || !isAnsweringReset()) {
      onChange(nextValue);
    }
  };

  return (
    <Slot.Root
      {...props}
      ref={composedRef}
      {...(onCheckedChange && { onCheckedChange: exceptForReset(onCheckedChange) })}
      {...(onValueChange && { onValueChange: exceptForReset(onValueChange) })}
    >
      {children}
    </Slot.Root>
  );
}

export { FollowsEvents, KeepsHeldValue };
