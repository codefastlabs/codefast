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
 * What a source is headed by: its `title`, or the name of its file.
 */
export function sourceLabel({ path, title }: Pick<ComponentSourceProps, "path" | "title">): string {
  return title ?? path.slice(path.lastIndexOf("/") + 1);
}

/**
 * A demo's file, or one `region` of it, highlighted at build time and headed by `title`, or by the file's name.
 *
 * @since 0.0.1
 */
export function ComponentSource({ children, code, path, title }: ComponentSourceProps): JSX.Element {
  return (
    <CodeBlockHeaderContext value={{ code, label: sourceLabel({ path, title }) }}>{children}</CodeBlockHeaderContext>
  );
}
