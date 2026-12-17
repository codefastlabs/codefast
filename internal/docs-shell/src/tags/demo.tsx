import type { InjectedTagProps, TagProps } from "@internal/docs-content/vocabulary";
import { Hydrate } from "@tanstack/react-start";
import { visible } from "@tanstack/react-start/hydration";
import type { JSX, ReactNode } from "react";
import { use } from "react";

import { demoModule } from "#page-loader";
import { CodeBlockHeaderContext } from "#tags/code-block";

type InjectedDemoProps = InjectedTagProps["Demo"];

/**
 * Props for {@link Demo}: the authored props plus the source the compiler adds.
 */
export interface DemoProps extends TagProps<"Demo">, InjectedDemoProps {
  readonly children?: ReactNode;
}

function Run({ name, source }: { readonly name: string; readonly source: ReactNode }): JSX.Element {
  const { default: Component } = use(demoModule(name));

  return <Component source={source} />;
}

/**
 * A demo run in place, with no frame or tabs of its own: the demo draws its own layout, and places the highlighted
 * code of the file `source` names where it shows it.
 *
 * @remarks
 * Hydrates when it scrolls into view, as `ComponentPreview` does
 * ([decision](../../DECISIONS.md#demos-hydrate-when-they-scroll-into-view)).
 */
export function Demo({ children, code, name, path }: DemoProps): JSX.Element {
  const source =
    code === undefined ? undefined : (
      <CodeBlockHeaderContext value={{ code, label: path ?? name }}>{children}</CodeBlockHeaderContext>
    );

  return (
    <div className="not-prose my-6" data-demo={name}>
      {/* `split={false}`: the route loader already loaded the demo's chunk, so there is nothing left to split off. */}
      <Hydrate split={false} when={visible()}>
        <Run name={name} source={source} />
      </Hydrate>
    </div>
  );
}
