import { cn } from "@codefast/ui/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import type { InjectedTagProps, TagProps } from "@internal/docs-content/vocabulary";
import type { JSX, ReactNode } from "react";
import { use } from "react";

import { demoModule } from "#page-loader";
import { CodeBlockHeaderContext } from "#tags/code-block";

type InjectedComponentPreviewProps = InjectedTagProps["ComponentPreview"];

/**
 * Props for {@link ComponentPreview}: the authored props plus the source the compiler adds.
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
 * The demo is prerendered in full and hydrates with the page; its module was loaded with the page, so the server HTML
 * holds no pending boundary. It is not wrapped in `<Hydrate>`: a context change above a deferred boundary, such as the
 * appearance provider settling the visitor's color scheme just after hydration, makes React drop the boundary's server
 * HTML ([decision](../../DECISIONS.md#demos-hydrate-with-the-page)).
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
        <Demo name={name} />
      </TabsContent>
      <TabsContent value="code">
        <CodeBlockHeaderContext value={{ code, label: `${name}.tsx` }}>{children}</CodeBlockHeaderContext>
      </TabsContent>
    </Tabs>
  );
}
