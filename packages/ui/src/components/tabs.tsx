import * as TabsPrimitive from "radix-ui/tabs";
import type { ComponentProps, JSX } from "react";

import { JoinsTrigger } from "#lib/own-ids";
import { TabsInView } from "#lib/tabs-in-view";
import { cn } from "#lib/utils";
import type { TabsListVariants } from "#variants/tabs";
import { tabsListVariants } from "#variants/tabs";

// ── Component: Tabs ──────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface TabsProps extends ComponentProps<typeof TabsPrimitive.Root> {
  /**
   * Whether an arrow key makes the tab it reaches active at once; with `manual`, Enter or Space does.
   *
   * @defaultValue `"automatic"`
   */
  activationMode?: ComponentProps<typeof TabsPrimitive.Root>["activationMode"];
  /**
   * The `value` of the tab that is active at first, when `value` does not decide it.
   */
  defaultValue?: ComponentProps<typeof TabsPrimitive.Root>["defaultValue"];
  /**
   * The reading direction, which decides the arrow key that goes to the next tab; without it, the `DirectionProvider`
   * above decides.
   */
  dir?: ComponentProps<typeof TabsPrimitive.Root>["dir"];
  /**
   * Called with a tab's `value` when it becomes active.
   */
  onValueChange?: ComponentProps<typeof TabsPrimitive.Root>["onValueChange"];
  /**
   * Whether the tabs stand in a row above the panels or in a column beside them, and which arrow keys move between them.
   *
   * @defaultValue `"horizontal"`
   */
  orientation?: ComponentProps<typeof TabsPrimitive.Root>["orientation"];
  /**
   * The `value` of the active tab, for an app that keeps it itself.
   */
  value?: ComponentProps<typeof TabsPrimitive.Root>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function Tabs({ className, orientation = "horizontal", ...props }: TabsProps): JSX.Element {
  return (
    <TabsPrimitive.Root
      className={cn("group/tabs flex min-w-0 gap-2 data-horizontal:flex-col", className)}
      data-orientation={orientation}
      data-slot="tabs"
      orientation={orientation}
      {...props}
    />
  );
}

// ── Component: TabsList ──────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface TabsListProps extends ComponentProps<typeof TabsPrimitive.List>, TabsListVariants {
  /**
   * `default` is a muted track with the active tab raised; `line` is plain tabs with a bar under the active one.
   *
   * @defaultValue `"default"`
   */
  variant?: TabsListVariants["variant"];
}

/**
 * @since 0.3.16-canary.0
 */
function TabsList({ className, variant = "default", ...props }: TabsListProps): JSX.Element {
  return (
    <TabsInView>
      <TabsPrimitive.List
        className={tabsListVariants({ className, variant })}
        data-slot="tabs-list"
        data-variant={variant}
        {...props}
      />
    </TabsInView>
  );
}

// ── Component: TabsTrigger ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface TabsTriggerProps extends ComponentProps<typeof TabsPrimitive.Trigger> {
  /**
   * The name of the panel this tab shows.
   */
  value: ComponentProps<typeof TabsPrimitive.Trigger>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function TabsTrigger({ className, ...props }: TabsTriggerProps): JSX.Element {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pe-1 has-data-[icon=inline-start]:ps-1 dark:text-muted-foreground dark:hover:text-foreground group-data-[variant=default]/tabs-list:data-active:shadow-sm group-data-[variant=line]/tabs-list:data-active:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent",
        "data-active:bg-background data-active:text-foreground dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground",
        "after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:-bottom-1.25 group-data-horizontal/tabs:after:h-0.5 group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-inset-e-1 group-data-vertical/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-active:after:opacity-100",
        // A list that scrolls cuts off what is past its edges, so the ring and the bar move inside.
        "group-data-overflowing/tabs-list:after:-bottom-px group-data-overflowing/tabs-list:focus-visible:-outline-offset-2",
        className,
      )}
      data-slot="tabs-trigger"
      {...props}
    />
  );
}

// ── Component: TabsContent ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * @since 0.3.16-canary.0
 */
interface TabsContentProps extends ComponentProps<typeof TabsPrimitive.Content> {
  /**
   * The `value` of the tab that shows this panel.
   */
  value: ComponentProps<typeof TabsPrimitive.Content>["value"];
}

/**
 * @since 0.3.16-canary.0
 */
function TabsContent({ className, ...props }: TabsContentProps): JSX.Element {
  return (
    <JoinsTrigger>
      <TabsPrimitive.Content
        className={cn(
          "flex-1 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
          className,
        )}
        data-slot="tabs-content"
        {...props}
      />
    </JoinsTrigger>
  );
}

// ── Exports ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export { Tabs, TabsContent, TabsList, TabsTrigger };
export type { TabsContentProps, TabsListProps, TabsProps, TabsTriggerProps };
