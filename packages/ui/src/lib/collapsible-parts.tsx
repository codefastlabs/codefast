// Only this file needs it, so a server component can still render the parts of a collapsible.
"use client";

import * as Slot from "radix-ui/slot";
import type { JSX, ReactElement } from "react";
import { createContext, use, useLayoutEffect, useMemo, useRef, useState } from "react";

interface ContentIdContextValue {
  /** The `id` that the app has given the content, if any. */
  readonly contentId: string | undefined;
  readonly setContentId: (contentId: string | undefined) => void;
}

const ContentIdContext = createContext<ContentIdContextValue | null>(null);

interface CollapsiblePartProps {
  /** The part of the collapsible, or all of it. */
  readonly children: ReactElement;
}

/**
 * Keeps the `id` of the content for the trigger, which comes before it.
 *
 * @since 0.20.0
 */
function ContentIdProvider({ children }: CollapsiblePartProps): JSX.Element {
  const [contentId, setContentId] = useState<string>();
  const context = useMemo(() => ({ contentId, setContentId }), [contentId]);

  return <ContentIdContext value={context}>{children}</ContentIdContext>;
}

/**
 * Tells the trigger which `id` the content has in the page, where `asChild` may have put it on another element.
 *
 * @since 0.20.0
 */
function SharesContentId({ children }: CollapsiblePartProps): JSX.Element {
  const setContentId = use(ContentIdContext)?.setContentId;
  const contentRef = useRef<HTMLElement>(null);

  // After every render, since the `id` can change, as that of a message does once it is saved.
  useLayoutEffect(() => {
    const id = contentRef.current?.id;

    setContentId?.(id && !id.startsWith("radix-") ? id : undefined);
  });

  useLayoutEffect(() => () => setContentId?.(undefined), [setContentId]);

  return <Slot.Root ref={contentRef}>{children}</Slot.Root>;
}

/**
 * Points the trigger at the content by the `id` that the app has given that.
 *
 * @remarks
 * Radix points it at the one it makes, also when the content has another.
 *
 * @since 0.20.0
 */
function ControlsContent({ children }: CollapsiblePartProps): JSX.Element {
  const contentId = use(ContentIdContext)?.contentId;

  // An `undefined` would take the place of what Radix gives.
  return <Slot.Root {...(contentId === undefined ? {} : { "aria-controls": contentId })}>{children}</Slot.Root>;
}

export { ContentIdProvider, ControlsContent, SharesContentId };
