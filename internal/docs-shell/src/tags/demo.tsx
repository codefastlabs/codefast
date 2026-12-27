import type { DemoCodeBlockProps } from "@internal/docs-content/manifest";
import type { InjectedTagProps, TagProps } from "@internal/docs-content/vocabulary";
import type { ChangeEvent, JSX, ReactNode } from "react";
import { Children } from "react";

import { CodeBlockHeaderContext, Pre } from "#components/code/code-block";
import { EnglishContent } from "#components/english-content";
import { HydrateOnView, RunningDemo } from "#components/running-demo";
import { useMessages } from "#messages/context";
import { useSite } from "#site-context";

type InjectedDemoProps = InjectedTagProps["Demo"];

/**
 * Props for {@link Demo}: the authored props plus the source the compiler adds.
 *
 * @since 0.0.1
 */
export interface DemoProps extends TagProps<"Demo">, InjectedDemoProps {
  readonly children?: ReactNode;
}

/** Code a demo writes as it runs, in the block the page's own code sits in. */
function DemoCodeBlock({ children, code, label }: DemoCodeBlockProps): JSX.Element {
  return (
    <CodeBlockHeaderContext value={{ code, label }}>
      <Pre>
        <code>{children}</code>
      </Pre>
    </CodeBlockHeaderContext>
  );
}

/** Scrolls a radio just checked fully into view: focus alone leaves one that is partly in view where it is. */
function revealChecked({ target }: ChangeEvent<HTMLElement>): void {
  if (target instanceof HTMLInputElement && target.type === "radio") {
    target.closest("label")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}

function DemoInPlace({ children, code, name, path, regions }: DemoProps): JSX.Element {
  const { version } = useSite().config;
  const messages = useMessages();
  // The compiler adds the whole file's fence first, then one per region in the order of `regions`.
  const [whole, ...fences] = Children.toArray(children);
  const label = path ?? name;
  const source =
    code === undefined ? undefined : <CodeBlockHeaderContext value={{ code, label }}>{whole}</CodeBlockHeaderContext>;
  const shown =
    regions === undefined
      ? undefined
      : Object.fromEntries(
          regions.map((region, index) => [
            region.name,
            <CodeBlockHeaderContext
              key={region.name}
              value={{ code: region.code, label: fileName(label), name: messages.code.region(label, region.name) }}
            >
              {fences[index]}
            </CodeBlockHeaderContext>,
          ]),
        );

  return (
    <div data-demo={name} onChange={revealChecked}>
      <HydrateOnView>
        <RunningDemo
          CodeBlock={DemoCodeBlock}
          name={name}
          path={path}
          regions={shown}
          source={source}
          version={version}
        />
      </HydrateOnView>
    </div>
  );
}

/**
 * A demo run in place, with no frame or tabs of its own: the demo draws its own layout, and places the highlighted
 * code of the file `source` names, or of the regions that file marks, where it shows it. Code it writes as it runs goes in
 * the `CodeBlock` it is handed.
 *
 * @remarks
 * Hydrates when it scrolls into view, as `ComponentPreview` does
 * ([decision](../../DECISIONS.md#demos-hydrate-when-they-scroll-into-view)).
 *
 * @since 0.0.1
 */
export function Demo(props: DemoProps): JSX.Element {
  return (
    <EnglishContent>
      <DemoInPlace {...props} />
    </EnglishContent>
  );
}

function fileName(filePath: string): string {
  return filePath.slice(filePath.lastIndexOf("/") + 1);
}
