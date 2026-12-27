import { cn } from "@codefast/ui/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import type { InjectedTagProps, TagProps } from "@internal/docs-content/vocabulary";
import type { Context, JSX, ReactNode } from "react";
import { createContext, use } from "react";

import { CodeBlockHeaderContext } from "#components/code/code-block";
import { HydrateOnView, RunningDemo } from "#components/running-demo";
import { demoFrameUrl } from "#demo-frame";
import { useEnglishLang, useMessages } from "#messages/context";

/**
 * The fragment a component page's first preview takes, which opens the page's outline.
 *
 * @since 0.0.1
 */
export const LEAD_PREVIEW_ID = "preview";

/**
 * The demo a component page opens with: its preview is taller, starts at the top of its box so an opened list has room
 * under it, and carries {@link LEAD_PREVIEW_ID}. No page but a component's sets it.
 *
 * @since 0.0.1
 */
export const LeadDemoContext: Context<string | undefined> = createContext<string | undefined>(undefined);

type InjectedComponentPreviewProps = InjectedTagProps["ComponentPreview"];

/**
 * Props for {@link ComponentPreview}: the authored props plus the source the compiler adds.
 *
 * @since 0.0.1
 */
export interface ComponentPreviewProps extends TagProps<"ComponentPreview">, InjectedComponentPreviewProps {
  readonly children?: ReactNode;
}

const FRAME_HEIGHT = { lg: "h-112", md: "h-80", sm: "h-44" } as const;

/**
 * A demo rendered as the real component, with its source one tab away.
 *
 * @remarks
 * The demo is prerendered in full, and its module was loaded with the page, so the server HTML holds no pending
 * boundary. It hydrates once it scrolls into view and keeps its server HTML until then, because nothing above it
 * re-renders after hydration ([decision](../../DECISIONS.md#demos-hydrate-when-they-scroll-into-view)).
 *
 * The element `<Hydrate>` renders is a grid as wide as the box, so a demo whose root is `w-full` has a width to fill, and
 * any other keeps its own.
 *
 * With `frame`, the demo runs in the site's demo page inside a frame instead, which loads as it nears the screen
 * ([decision](../../DECISIONS.md#an-example-about-an-open-overlay-runs-in-a-frame)).
 *
 * @since 0.0.1
 */
export function ComponentPreview({
  align = "center",
  children,
  code,
  frame,
  heading,
  name,
}: ComponentPreviewProps): JSX.Element {
  const { preview } = useMessages();
  const englishLang = useEnglishLang();
  const lead = use(LeadDemoContext) === name;
  const tabs = (
    <Tabs className="gap-0" defaultValue="preview">
      <TabsList aria-label={preview.views(heading)} className="mb-2" variant="line">
        <TabsTrigger className="hit-area" value="preview">
          {preview.preview}
        </TabsTrigger>
        <TabsTrigger className="hit-area" value="code">
          {preview.code}
        </TabsTrigger>
      </TabsList>
      <TabsContent
        className={cn(
          "flex rounded-xl border border-border",
          frame === undefined
            ? cn(
                "p-8 *:grid *:w-full *:grid-cols-1",
                lead ? "min-h-85 items-start" : cn("min-h-56", align === "center" ? "items-center" : "items-start"),
                align === "center" ? "*:justify-items-center" : "*:justify-items-start",
              )
            : "overflow-hidden",
        )}
        data-demo={name}
        lang={frame === undefined ? englishLang : undefined}
        value="preview"
      >
        {frame === undefined ? (
          <HydrateOnView>
            <RunningDemo name={name} />
          </HydrateOnView>
        ) : (
          <iframe
            className={cn("block w-full", FRAME_HEIGHT[frame])}
            loading="lazy"
            src={demoFrameUrl(name)}
            title={preview.demo(heading ?? name)}
          />
        )}
      </TabsContent>
      <TabsContent value="code">
        <CodeBlockHeaderContext value={{ code, label: `${name}.tsx` }}>{children}</CodeBlockHeaderContext>
      </TabsContent>
    </Tabs>
  );

  return lead ? (
    <div className="scroll-mt-[calc(var(--header-height)+1.5rem)]" id={LEAD_PREVIEW_ID}>
      {/* The page starts here for a screen reader's heading list, and a demo's own headings come under it. */}
      <h2 className="sr-only" data-pagefind-ignore="">
        {preview.preview}
      </h2>
      {tabs}
    </div>
  ) : (
    tabs
  );
}
