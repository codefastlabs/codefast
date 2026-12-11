import { cn } from "@codefast/ui/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import type { InjectedTagProps, TagProps } from "@internal/docs-content/vocabulary";
import { Hydrate } from "@tanstack/react-start";
import { visible } from "@tanstack/react-start/hydration";
import type { JSX, ReactNode } from "react";
import { use } from "react";

import { demoModule } from "#page-loader";
import { CodeBlockHeaderContext } from "#tags/code-block";

type InjectedComponentPreviewProps = InjectedTagProps["ComponentPreview"];

/**
 * Props for {@link ComponentPreview}: the authored props plus the source the compiler adds.
 *
 * @since 0.0.1
 */
export interface ComponentPreviewProps extends TagProps<"ComponentPreview">, InjectedComponentPreviewProps {
  readonly children?: ReactNode;
}

function Demo({ name }: { readonly name: string }): JSX.Element {
  const { default: Component } = use(demoModule(name));

  return <Component />;
}

/**
 * A demo rendered as the real component, with its source one tab away.
 *
 * @remarks
 * The demo is prerendered in full, and its module was loaded with the page, so the server HTML holds no pending
 * boundary. It hydrates once it scrolls into view and keeps its server HTML until then, because nothing above it
 * re-renders after hydration ([decision](../../DECISIONS.md#demos-hydrate-when-they-scroll-into-view)).
 *
 * @since 0.0.1
 */
export function ComponentPreview({ align = "center", children, code, name }: ComponentPreviewProps): JSX.Element {
  return (
    <Tabs className="not-prose my-6 gap-0" defaultValue="preview">
      <TabsList aria-label="Demo views" className="mb-2" variant="line">
        <TabsTrigger value="preview">Preview</TabsTrigger>
        <TabsTrigger value="code">Code</TabsTrigger>
      </TabsList>
      <TabsContent
        className={cn(
          "flex min-h-56 rounded-xl border border-border p-8",
          align === "center" ? "items-center justify-center" : "items-start justify-start",
        )}
        data-demo={name}
        value="preview"
      >
        {/* `split={false}`: the route loader already loaded the demo's chunk, so there is nothing left to split off. */}
        <Hydrate split={false} when={visible()}>
          <Demo name={name} />
        </Hydrate>
      </TabsContent>
      <TabsContent value="code">
        <CodeBlockHeaderContext value={{ code, label: `${name}.tsx` }}>{children}</CodeBlockHeaderContext>
      </TabsContent>
    </Tabs>
  );
}
