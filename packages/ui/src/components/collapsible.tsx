import * as CollapsiblePrimitive from "radix-ui/collapsible";
import type { ComponentProps, JSX } from "react";

import { ContentIdProvider, ControlsContent, SharesContentId } from "#lib/collapsible-parts";
import { behaviorSlot } from "#lib/slot";

// ── Component: Collapsible ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface CollapsibleProps extends ComponentProps<typeof CollapsiblePrimitive.Root> {
  /**
   * Whether the content starts shown, when `open` does not decide it.
   *
   * @defaultValue false
   */
  defaultOpen?: ComponentProps<typeof CollapsiblePrimitive.Root>["defaultOpen"];
  /**
   * Turns off the trigger; `open` still shows and hides the content.
   *
   * @defaultValue false
   */
  disabled?: ComponentProps<typeof CollapsiblePrimitive.Root>["disabled"];
  /**
   * Called with the new state when the trigger shows or hides the content.
   */
  onOpenChange?: ComponentProps<typeof CollapsiblePrimitive.Root>["onOpenChange"];
  /**
   * Whether the content is shown, for an app that keeps the state itself.
   */
  open?: ComponentProps<typeof CollapsiblePrimitive.Root>["open"];
}

/**
 * @since 0.3.16-canary.0
 */
function Collapsible({ ...props }: CollapsibleProps): JSX.Element {
  return (
    <ContentIdProvider>
      <CollapsiblePrimitive.Root {...behaviorSlot("collapsible", props.asChild)} {...props} />
    </ContentIdProvider>
  );
}

// ── Component: CollapsibleTrigger ────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type CollapsibleTriggerProps = ComponentProps<typeof CollapsiblePrimitive.CollapsibleTrigger>;

/**
 * @since 0.3.16-canary.0
 */
function CollapsibleTrigger({ ...props }: CollapsibleTriggerProps): JSX.Element {
  return (
    <ControlsContent>
      <CollapsiblePrimitive.CollapsibleTrigger {...behaviorSlot("collapsible-trigger", props.asChild)} {...props} />
    </ControlsContent>
  );
}

// ── Component: CollapsibleContent ────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
type CollapsibleContentProps = ComponentProps<typeof CollapsiblePrimitive.CollapsibleContent>;

/**
 * @since 0.3.16-canary.0
 */
function CollapsibleContent({ ...props }: CollapsibleContentProps): JSX.Element {
  return (
    <SharesContentId>
      <CollapsiblePrimitive.CollapsibleContent {...behaviorSlot("collapsible-content", props.asChild)} {...props} />
    </SharesContentId>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Collapsible, CollapsibleContent, CollapsibleTrigger };
export type { CollapsibleContentProps, CollapsibleProps, CollapsibleTriggerProps };
