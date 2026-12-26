import { cn } from "@codefast/ui/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import type { JSX, ReactNode } from "react";

import { CODE_FRAME_CLASS, CODE_HEAD_CLASS } from "#components/code/code-styles";
import { CopyButton } from "#components/code/copy-button";

/**
 * A tab of {@link CodeTabs}, with the panel it opens.
 *
 * @since 0.0.1
 */
export interface CodeTab<Value extends string> {
  /** The panel: its code in a `CodePre`. */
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
  readonly tabs: ReadonlyArray<CodeTab<Value>>;
  /** The tab whose panel shows. */
  readonly value: Value;
}

/**
 * A code panel with a tab for each of its views, such as an example's code and output, and one copy button, which copies
 * the view that shows.
 *
 * @since 0.0.1
 */
export function CodeTabs<Value extends string>({
  "aria-label": label,
  "data-slot": slot,
  onValueChange,
  tabs,
  value,
}: CodeTabsProps<Value>): JSX.Element {
  const shown = tabs.find((tab) => tab.value === value);

  return (
    <figure className={CODE_FRAME_CLASS} data-slot={slot}>
      <Tabs
        value={value}
        onValueChange={(next) => {
          const picked = tabs.find((tab) => tab.value === next);

          if (picked !== undefined) {
            onValueChange(picked.value);
          }
        }}
      >
        <div className={cn(CODE_HEAD_CLASS, "ps-1")}>
          <TabsList aria-label={label} variant="line">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.value} className="hit-area" value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {shown === undefined ? null : <CopyButton label={shown.copyLabel} text={shown.text} />}
        </div>
        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            {tab.content}
          </TabsContent>
        ))}
      </Tabs>
    </figure>
  );
}
