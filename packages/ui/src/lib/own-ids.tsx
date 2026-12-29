// Only this file needs it, so a server component can still render the parts that use this.
"use client";

import { useComposedRefs } from "radix-ui/internal";
import * as Slot from "radix-ui/slot";
import type { ComponentProps, JSX, ReactElement } from "react";

/** Points an attribute at an element that has an `id` of the app's own, where Radix points it at one of its making. */
function pointAt(part: Element, attribute: "aria-controls" | "aria-labelledby", { id }: Element): void {
  const madeId = part.getAttribute(attribute);

  if (id && id !== madeId && madeId?.startsWith("radix-")) {
    part.setAttribute(attribute, id);
  }
}

function joinTrigger(content: HTMLElement | null): void {
  // An accordion's panel is there while it is closed, but Radix joins only an open one to its trigger.
  const part = content?.closest("[aria-labelledby]");

  if (!part) {
    return;
  }

  const nameId = part.getAttribute("aria-labelledby") ?? "";
  // Radix makes both ids of a tab from one, which leads to the trigger when the app gives both parts theirs.
  const triggers = [part.id, nameId.replace("-trigger-", "-content-")].map(
    (contentId) => `[aria-controls=${JSON.stringify(contentId)}]`,
  );
  const page = part.ownerDocument;
  const trigger = page.getElementById(nameId) ?? page.querySelector(triggers.join());

  if (trigger) {
    pointAt(part, "aria-labelledby", trigger);
    pointAt(trigger, "aria-controls", part);
  }
}

/**
 * Joins a menu or a panel and its trigger by the ids they have, around the content or around what it shows while it is
 * open.
 *
 * @remarks
 * Radix joins them by the ids it makes, also when the app gives one of its own, though its dialog follows that.
 *
 * @since 0.20.0
 */
function JoinsTrigger({ ref, ...props }: ComponentProps<typeof Slot.Root>): JSX.Element {
  const composedRef = useComposedRefs(ref, joinTrigger);

  return <Slot.Root {...props} ref={composedRef} />;
}

function nameGroup(label: HTMLElement | null): void {
  const group = label?.closest('[role="group"]');

  if (label && group) {
    pointAt(group, "aria-labelledby", label);
  }
}

interface NamesGroupProps {
  /** The label. */
  readonly children: ReactElement;
}

/**
 * Names a group by the `id` that the label in it has.
 *
 * @since 0.20.0
 */
function NamesGroup({ children }: NamesGroupProps): JSX.Element {
  return <Slot.Root ref={nameGroup}>{children}</Slot.Root>;
}

export { JoinsTrigger, NamesGroup };
