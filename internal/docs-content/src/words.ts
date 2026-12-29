/** What docs-content says beside a page's own words. A site gives it the words of every language it ships. */

/**
 * The fixed words of the Markdown a site serves, in one language.
 *
 * @since 0.0.4
 */
export interface MarkdownWords {
  /** Names the API reference a page links. */
  readonly api: string;
  readonly categories: string;
  readonly chain: { readonly fault: string; readonly picked: string };
  /** Heads the list of the packages that a site leads to. */
  readonly packages: string;
  /** Heads the list of a site's pages. */
  readonly pages: string;
  readonly parts: { readonly renders: string; readonly write: string };
  /** How to change the choice of analytics, cut around the two names in it: this page, and the control of every site. */
  readonly privacyChoices: readonly [before: string, page: string, between: string, control: string, after: string];
  readonly props: {
    readonly default: string;
    readonly description: string;
    readonly prop: string;
    readonly required: string;
    readonly type: string;
    /** When only some sides of a union take a prop: another prop has one of `values`. */
    readonly when: (prop: string, values: ReadonlyArray<string>) => string;
  };
  readonly storedItems: {
    readonly lasts: string;
    readonly name: string;
    readonly purpose: string;
    readonly where: string;
  };
}

/**
 * All that docs-content says in one language.
 *
 * @since 0.0.4
 */
export interface DocsWords {
  /** Writes a count as prose does, for what a page counts of itself: its `{{paths}}`, and the `{{steps}}` of each. */
  readonly countWord: (count: number) => string;
  /** What heads the first column of a table of keys, by which the table is known. */
  readonly key: string;
  readonly markdown: MarkdownWords;
}
