import { cn } from "@codefast/ui/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import type { JSX, ReactNode } from "react";

import { CODE_FRAME_CLASS, CODE_HEAD_CLASS } from "#parts/code/code-styles";
import { CopyButton } from "#parts/code/copy-button";

/**
 * A panel in the one cell that all of them share, which its code fills. One that is not open keeps its room, and no key
 * or screen reader reaches it.
 */
const STEADY_PANEL_CLASS = "col-start-1 row-start-1 grid min-w-0 data-[state=inactive]:invisible";

/** A tab of {@link CodeTabs}, with the panel it opens. */
interface CodeTab<Value extends string> {
  /** The panel: its code in a `CodePre`, or a command in a `CommandLine`. */
  readonly content: ReactNode;
  /** The copy button's accessible name while the panel shows, such as "Copy output". */
  readonly copyLabel: string;
  readonly label: ReactNode;
  /** What the copy button copies while the panel shows. */
  readonly text: string;
  readonly value: Value;
}

/**
 * Props for {@link CodeTabs}.
 *
 * @since 0.0.1
 */
export interface CodeTabsProps<Value extends string> {
  /** What the tabs choose between, such as "Package manager". */
  readonly "aria-label": string;
  readonly "data-slot": string;
  readonly onValueChange: (value: Value) => void;
  /** Keeps the panel as tall as the tallest view, so that a change of tab moves nothing below it. */
  readonly steady?: boolean | undefined;
  readonly tabs: ReadonlyArray<CodeTab<Value>>;
  /** The tab whose panel shows. */
  readonly value: Value;
}

/**
 * A code panel with a tab for each of its views, such as an example's code and output, and one copy button, which copies
 * the view that shows.
 *
 * @remarks
 * The tab row fills its header, so that the bar under the tab that shows lies on the header's line, and the code starts
 * right below it.
 *
 * @since 0.0.1
 */
export function CodeTabs<Value extends string>({
  "aria-label": label,
  "data-slot": slot,
  onValueChange,
  steady = false,
  tabs,
  value,
}: CodeTabsProps<Value>): JSX.Element {
  const shown = tabs.find((tab) => tab.value === value);

  return (
    <figure className={CODE_FRAME_CLASS} data-slot={slot}>
      <Tabs
        className="gap-0"
        value={value}
        onValueChange={(next) => {
          const picked = tabs.find((tab) => tab.value === next);

          if (picked !== undefined) {
            onValueChange(picked.value);
          }
        }}
      >
        <div className={cn(CODE_HEAD_CLASS, "ps-1")}>
          <TabsList aria-label={label} className="p-0" variant="line">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.value} className="hit-area h-full" value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {/* A button of its own for each view: "Copied" says nothing about a view that was not copied. */}
          {shown === undefined ? null : <CopyButton key={shown.value} label={shown.copyLabel} text={shown.text} />}
        </div>
        <div className={steady ? "grid" : undefined}>
          {tabs.map((tab) => (
            // The code box inside stops Tab when it scrolls. The panel would always, with a ring that the frame cuts off.
            <TabsContent
              key={tab.value}
              className={steady ? STEADY_PANEL_CLASS : undefined}
              forceMount={steady ? true : undefined}
              tabIndex={undefined}
              value={tab.value}
            >
              {tab.content}
            </TabsContent>
          ))}
        </div>
      </Tabs>
    </figure>
  );
}
