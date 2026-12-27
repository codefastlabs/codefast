import type { InjectedTagProps, TagProps } from "@internal/docs-content/vocabulary";
import type { JSX, ReactNode } from "react";

import { CodeBlockHeaderContext } from "#components/code/code-block";
import { CAPTION_CODE_CLASS } from "#components/code/code-styles";
import { useMessages } from "#messages/context";

type InjectedComponentSourceProps = InjectedTagProps["ComponentSource"];

/**
 * Props for {@link ComponentSource}: the authored props plus the source the compiler adds.
 *
 * @since 0.0.1
 */
export interface ComponentSourceProps extends TagProps<"ComponentSource">, InjectedComponentSourceProps {
  readonly children?: ReactNode;
}

/**
 * A demo's whole file, highlighted at build time and headed by its path in the repository; with `region`, that region
 * under the file's name, captioned with where it comes from.
 *
 * @since 0.0.1
 */
export function ComponentSource({ children, code, path, region, title }: ComponentSourceProps): JSX.Element {
  const messages = useMessages();

  if (region === undefined) {
    return <CodeBlockHeaderContext value={{ code, label: title ?? path }}>{children}</CodeBlockHeaderContext>;
  }

  return (
    <div className="flex min-w-0 flex-col gap-2" data-slot="component-source">
      <CodeBlockHeaderContext
        value={{
          code,
          label: title ?? path.slice(path.lastIndexOf("/") + 1),
          name: messages.code.region(title ?? path, region),
        }}
      >
        {children}
      </CodeBlockHeaderContext>
      <p className="text-xs text-muted-foreground">
        {messages.code.source(
          <code className={CAPTION_CODE_CLASS}>{path}</code>,
          <code className={CAPTION_CODE_CLASS}>{region}</code>,
        )}
      </p>
    </div>
  );
}
