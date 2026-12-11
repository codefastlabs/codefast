/** `list`: the suite's scenarios, and which library implements each. */
import type { ChildResponse } from "#protocol";
import { renderText } from "#report";
import { runChildProcess } from "#spawn";
import type { SuiteConfig } from "#suite";

/** The schema version a catalog carries; bumped when a reader would misread the new shape. */
export const CATALOG_SCHEMA = 1;

/** One scenario as the suite declares it, and the libraries that implement it. */
export interface CatalogEntry {
  readonly id: string;
  readonly group: string;
  readonly description: string;
  readonly batch: number;
  readonly libraries: ReadonlyArray<string>;
}

/** A suite's catalog: the document `list --json` prints. */
export interface Catalog {
  readonly schema: typeof CATALOG_SCHEMA;
  readonly title: string;
  readonly subject: string;
  readonly competitors: ReadonlyArray<string>;
  readonly scenarios: ReadonlyArray<CatalogEntry>;
}

/** Asks every library's child which scenarios it implements; builds and times nothing. */
export async function runList(suite: SuiteConfig): Promise<Catalog> {
  const libraries = [suite.subject, ...suite.competitors];
  const request = { mode: "list", only: null, seed: 1, sampling: "quick" } as const;
  const responses: Array<ChildResponse> = [];
  for (const library of libraries) {
    responses.push(await runChildProcess(suite.directory, library, request));
  }
  return {
    schema: CATALOG_SCHEMA,
    title: suite.title,
    subject: suite.subject.name,
    competitors: suite.competitors.map((library) => library.name),
    scenarios: suite.scenarios.map((scenario) => ({
      id: scenario.id,
      group: scenario.group,
      description: scenario.description,
      batch: scenario.batch,
      libraries: libraries
        .filter((_, index) => responses[index]?.implemented.includes(scenario.id) === true)
        .map((library) => library.name),
    })),
  };
}

/** Renders a catalog for the terminal: one row per scenario, how many libraries run it, and what it does. */
export function renderCatalog(catalog: Catalog): string {
  const total = 1 + catalog.competitors.length;
  return [
    catalog.title,
    "",
    renderText({
      headers: ["Scenario", "Group", "Libraries", "Description"],
      rows: catalog.scenarios.map((entry) => [
        entry.id,
        entry.group,
        entry.libraries.length === total ? "all" : entry.libraries.join(", "),
        entry.description,
      ]),
      figuresFrom: 4,
    }),
  ].join("\n");
}
