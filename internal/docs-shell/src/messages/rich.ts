import type { ReactNode } from "react";
import { createElement, Fragment } from "react";

/**
 * Writes a sentence that holds elements, such as code or a link, each where the sentence places it.
 *
 * @remarks
 * No JSX: the site build has Node load the tables that use it.
 *
 * @since 0.0.4
 */
export function rich(text: TemplateStringsArray, ...elements: ReadonlyArray<ReactNode>): ReactNode {
  return createElement(Fragment, null, ...text.flatMap((part, index) => [part, elements[index]]));
}
