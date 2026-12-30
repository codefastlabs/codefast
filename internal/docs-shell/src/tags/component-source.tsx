import type { InjectedTagProps, TagProps } from "@internal/docs-content/vocabulary";
import type { JSX, ReactNode } from "react";

import { CodeBlockHeaderContext } from "#parts/code/code-block";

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
 * A demo's file, or one `region` of it, highlighted at build time and headed by `title`, or by the file's name. Where a
 * page shows several regions of one file, each tells assistive technology which one it is.
 *
 * @since 0.0.1
 */
export function ComponentSource({ children, code, path, region, title }: ComponentSourceProps): JSX.Element {
  const label = title ?? path.slice(path.lastIndexOf("/") + 1);

  return (
    <CodeBlockHeaderContext value={{ code, label, name: region === undefined ? undefined : `${label}, ${region}` }}>
      {children}
    </CodeBlockHeaderContext>
  );
}
