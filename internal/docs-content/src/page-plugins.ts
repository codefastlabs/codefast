/** What every page goes through between its parse and its HTML, in a site's build and in a check without one. */

import path from "node:path";

import { listExamples } from "@internal/docs-capture/node-examples";
import type { PluggableList } from "unified";

import { DEMOS_FOLDER } from "#collect";
import { remarkDemoSources } from "#demo-sources";
import { remarkExampleSources } from "#example-sources";
import { remarkFacts } from "#facts";
import { remarkDocsGuard } from "#guard";
import { remarkHeadingIds } from "#headings";
import { remarkKeyTables } from "#key-tables";
import type { DocsPlaces } from "#language";
import { remarkOutline } from "#outline";
import { remarkPageExports } from "#page-exports";
import { remarkRelated } from "#related";

/**
 * Options for {@link pagePlugins}.
 *
 * @since 0.0.1
 */
export interface PagePluginsOptions extends DocsPlaces {
  /** The demo names a page may reference. */
  readonly demoNames: ReadonlySet<string>;
  /** Absolute path that shown file names are relative to, usually the repository root. */
  readonly displayRoot: string;
  /** Absolute path of the package's `examples/`, for sites whose pages show `<Example>`. */
  readonly examplesDir?: string | undefined;
  /**
   * Called with each demo file or example folder a page reads, and the English page it translates, so a dev server can
   * recompile the page.
   */
  readonly onDependency?: ((dependency: string, page: string) => void) | undefined;
  /** Every page URL on the site, which an internal link must match. */
  readonly pageUrls: ReadonlySet<string>;
}

/**
 * The remark plugins a page goes through, in order. The guard and the outline of a translation come before any that adds
 * nodes, so they see only what the author wrote.
 *
 * @since 0.0.1
 */
export function pagePlugins(options: PagePluginsOptions): PluggableList {
  const { demoNames, displayRoot, docsDir, examplesDir, facts, languages, onDependency, pageUrls } = options;
  const places: DocsPlaces = { docsDir, facts, languages };
  const exampleNames = new Set(examplesDir === undefined ? [] : listExamples(examplesDir));
  const exampleSources: PluggableList =
    examplesDir === undefined ? [] : [[remarkExampleSources, { displayRoot, examplesDir, onDependency }]];

  return [
    [remarkFacts, places],
    [remarkDocsGuard, { ...places, demoNames, exampleNames, pageUrls }],
    [remarkOutline, { ...places, onDependency }],
    [remarkDemoSources, { demosDir: path.join(docsDir, DEMOS_FOLDER), displayRoot, onDependency }],
    ...exampleSources,
    [remarkRelated, { demoNames }],
    remarkKeyTables,
    [remarkHeadingIds, places],
    remarkPageExports,
  ];
}
