import type { InjectedTagProps, TagProps } from "@internal/docs-content/vocabulary";
import type { JSX, ReactNode } from "react";

import { CodeBlockHeaderContext } from "#tags/code-block";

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
 * A demo's whole file, highlighted at build time and headed by its path in the repository.
 *
 * @since 0.0.1
 */
export function ComponentSource({ children, code, path, title }: ComponentSourceProps): JSX.Element {
  return <CodeBlockHeaderContext value={{ code, label: title ?? path }}>{children}</CodeBlockHeaderContext>;
}
