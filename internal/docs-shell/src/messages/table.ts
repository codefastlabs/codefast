/** The shape of the shell's message tables: every word the shell itself says, in one language. */

import type { Appearance } from "@codefast/theme";
import type { ReactNode } from "react";

import type { GuideKind } from "#data/page-kind";
import type { SiteLanguage } from "#messages/languages";
import type { MarkColorId } from "#site/brand";
import type { LogoPart } from "#site/brand-files";
import type { BrandFileUse, BrandPictureId } from "#site/brand-pictures";
import type { PackageGroup } from "#site/package-facts";
import type { TabId } from "#site/site-config";

/**
 * Every word the shell says in one language, for the eye and for a screen reader, by the part that says it.
 *
 * @remarks
 * A page's own words are the page's, and a name stays as it is in every language: a product, a package, a file, code.
 * A sentence with an element in it, such as code or a link, takes the element as a `ReactNode` and says where it goes.
 *
 * @since 0.0.4
 */
export interface Messages {
  /** The language of the table, as the language tag `<html lang>` takes. */
  readonly language: SiteLanguage;

  /** The choice of a filter that leaves nothing out. */
  readonly all: string;
  /** What joins the last two names of a list, with its spaces. */
  readonly and: string;
  /** Writes a count as prose does: a word up to ten, digits above. */
  readonly countWord: (count: number) => string;
  /** Writes a `YYYY-MM-DD` day in full, or `short` for a narrow cell. */
  readonly day: (day: string, short?: boolean) => string;
  /** What a link to another site says about itself to a screen reader. */
  readonly externalLink: string;

  /** The page's split button: copy it, read its Markdown, ask an assistant. */
  readonly actions: {
    readonly chatgpt: string;
    readonly claude: string;
    readonly copied: string;
    readonly copiedStatus: string;
    readonly copy: string;
    readonly failed: string;
    readonly failedStatus: string;
    readonly llms: string;
    readonly markdown: string;
    readonly more: string;
    /** The first message an assistant is opened with. */
    readonly prompt: (markdownUrl: string) => string;
  };

  readonly anatomy: {
    readonly parts: string;
    readonly renders: string;
    readonly write: string;
  };

  readonly appearance: {
    readonly current: (name: string) => string;
    readonly names: Readonly<Record<Appearance, string>>;
    readonly saving: string;
    readonly title: string;
  };

  readonly baseline: {
    readonly andUp: (version: string) => string;
    readonly license: { readonly label: string; readonly note: string };
    /** The Node.js floor: the same in every package, or the highest of them. */
    readonly node: { readonly highest: string; readonly same: string };
    /** Who needs React: the packages at the highest floor, then, after each `lower` floor, the ones that ask for less. */
    readonly react: {
      readonly every: string;
      readonly lower: (names: string, version: string) => string;
      readonly some: (names: string, lower: string) => string;
    };
    readonly typescript: string;
    /** The major version every package is on; `zero` while that is 0, whose minors may break. */
    readonly versions: { readonly label: string; readonly stable: string; readonly zero: string };
  };

  readonly brand: {
    readonly dark: string;
    /** Names the button that saves a file: what the button shows, then the picture it is beside. */
    readonly download: (file: string, picture: string) => string;
    readonly light: string;
    /** The columns of the table of names, and what the table is. */
    readonly names: {
      readonly avoid: string;
      readonly caption: string;
      readonly label: string;
      readonly use: string;
      readonly write: string;
    };
    /** Each picture of the logo: its caption, what it shows for a reader who cannot see it, and the rule it states. */
    readonly pictures: Readonly<
      Record<BrandPictureId, { readonly alt: string; readonly name: string; readonly note?: string }>
    >;
    readonly role: string;
    /** What each color of the mark is for. */
    readonly roles: Readonly<Record<MarkColorId, string>>;
    /** The sizes of the smallest lockup, such as `16px` and `14px`. */
    readonly smallest: (mark: string, word: string) => string;
    readonly token: string;
    readonly tokens: string;
    readonly tokensCaption: string;
    /** What tells a file from another of the same format. */
    readonly uses: Readonly<Record<BrandFileUse, string>>;
  };

  readonly buildingBlocks: {
    readonly hooks: (count: number) => string;
    /** Ends the list of the hooks a page names when it leaves some out. */
    readonly more: (count: number) => string;
    readonly primitives: (count: number) => string;
    /** Names in backticks are set as code. */
    readonly style: (variant: string, merge: string) => string;
    readonly title: string;
    readonly unstyled: (names: string) => string;
    readonly variants: (count: number) => string;
  };

  /** What a screen reader hears before a callout that warns, with the space after it. */
  readonly callout: {
    readonly warning: string;
  };

  /** What a screen reader hears before the note of a marked card, with the space after it. */
  readonly chain: {
    readonly fault: string;
    readonly picked: string;
  };

  readonly code: {
    readonly copied: string;
    readonly copiedStatus: string;
    readonly copy: string;
    readonly failed: string;
    readonly failedStatus: string;
    /** Names a box of code that scrolls, by what the code is when that is known. */
    readonly scrolls: (name?: string) => string;
  };

  readonly component: {
    readonly install: string;
    readonly parts: (count: number) => string;
  };

  readonly consent: {
    readonly accept: string;
    readonly accepted: string;
    /** Says where to change the choice, given the name of the control that does. */
    readonly change: (choices: ReactNode) => ReactNode;
    readonly close: string;
    readonly decline: string;
    readonly declined: string;
    /** Names the picture of the banner that a page draws. */
    readonly figure: string;
    readonly policy: string;
    readonly question: string;
    readonly title: string;
  };

  readonly example: {
    readonly captured: (path: ReactNode) => ReactNode;
    readonly check: string;
    /** What `runIn` links to the repository. */
    readonly clone: string;
    readonly code: string;
    readonly copyCommand: string;
    readonly copyOutput: string;
    readonly cross: string;
    /** Says that the code shown is a part of `file`. */
    readonly excerpt: (file: ReactNode) => ReactNode;
    readonly files: (name: string) => string;
    readonly output: string;
    readonly outputScrolls: string;
    /** Says which folder of a clone the run command is typed in, and what it takes the first time. */
    readonly runIn: (folder: ReactNode, clone: ReactNode) => ReactNode;
    readonly runScrolls: string;
    /** Names an example by its number, and by the group it sits in when that is given. */
    readonly title: (number: string, group?: string) => string;
    readonly walkthrough: string;
  };

  readonly filter: {
    readonly clear: string;
    /** Names the filter of a section, by the title of its folder. */
    readonly label: (title: string) => string;
    readonly next: string;
    readonly none: (noun: string, query: string) => string;
    /** What one page of a section and several are called, from the title of its folder. */
    readonly noun: (title: string) => readonly [one: string, many: string];
    readonly placeholder: string;
    readonly placeholderWithApis: string;
    readonly reads: string;
    readonly readsApis: (noun: string) => string;
  };

  readonly footer: {
    readonly brand: string;
    readonly license: string;
    readonly privacy: string;
    readonly resources: string;
    readonly sponsor: string;
    readonly tagline: string;
    readonly thisPackage: string;
  };

  readonly gallery: {
    readonly categories: string;
    readonly category: string;
    readonly every: (count: number) => string;
    readonly explain: string;
    readonly filter: string;
    /** Opens the gallery of every component, or of one category. */
    readonly lead: (count: number, category?: string) => string;
    readonly noun: string;
    readonly placeholder: string;
    readonly showAll: (total: number) => string;
    readonly showing: (shown: number, total: number, category?: string) => string;
  };

  readonly header: {
    readonly changelog: (version: string) => string;
    readonly github: string;
    readonly home: string;
    readonly main: string;
    readonly sections: (site: string) => string;
  };

  readonly hero: {
    /** What the tabs of a hero with several programs choose between. */
    readonly programs: string;
  };

  readonly install: {
    readonly command: (manager: string) => string;
    readonly commandFor: (name: string) => string;
    readonly copy: string;
    readonly copyFor: (name: string) => string;
    readonly managers: string;
  };

  /** The kinds of guide: above a page's title, and in the short form a search result has room for. */
  readonly kinds: Readonly<Record<GuideKind, { readonly eyebrow: string; readonly short: string }>>;

  /** The control that opens the page in another language. */
  readonly languages: {
    /**
     * Names the control by the language of the page and its short code. The code is the label a reader sees, so it
     * stands outside brackets: speech control leaves out what a name has in them.
     */
    readonly current: (name: string, code: string) => string;
    readonly title: string;
    /** Under a language the page is not translated into. */
    readonly untranslated: string;
  };

  /** The menu that a right-click or a long press on the logo opens. */
  readonly logo: {
    readonly brand: string;
    readonly copied: string;
    readonly copy: Readonly<Record<LogoPart, string>>;
    readonly copiedStatus: Readonly<Record<LogoPart, string>>;
    readonly failed: string;
    readonly failedStatus: string;
    /** What the menu is, to a screen reader. */
    readonly menu: string;
  };

  readonly menu: {
    /** Leaves the languages for the menu they were opened from. */
    readonly back: string;
    readonly close: string;
    readonly title: string;
  };

  readonly nav: {
    /** Leads the pages of a section to its own page, by the title of its folder. */
    readonly all: (title: string) => string;
    readonly allCommands: string;
    readonly allPresets: string;
    readonly apiOverview: string;
    readonly overlays: string;
    readonly overview: (title: string) => string;
    readonly presets: string;
    readonly title: string;
  };

  readonly notFound: {
    /** The title of the browser's tab. */
    readonly document: (site: string) => string;
    readonly onHub: (site: string) => string;
    readonly onSite: (site: string) => string;
    readonly otherPackages: string;
    readonly packages: string;
    readonly title: string;
  };

  readonly packageGrid: {
    readonly onGithub: string;
    readonly show: string;
  };

  readonly packages: {
    readonly apps: string;
    /** What the package menu says Dấu is. */
    readonly dau: string;
    readonly every: string;
    readonly groups: Readonly<Record<PackageGroup, string>>;
    readonly title: string;
  };

  /** The frame around every docs page. */
  readonly page: {
    readonly backToTop: string;
    readonly breadcrumb: string;
    /** What the hub calls its first page. */
    readonly home: string;
    readonly concepts: string;
    readonly edit: string;
    readonly goHome: string;
    readonly goOverview: string;
    /** Said while a page that a link leads to is on its way. */
    readonly loading: string;
    readonly next: string;
    readonly onGithub: string;
    readonly onThisPage: string;
    readonly pager: string;
    readonly previous: string;
    readonly skip: string;
    /** The note over a page with no translation yet, whose text is the English one. */
    readonly untranslated: { readonly link: string; readonly text: string; readonly title: string };
  };

  readonly pageError: {
    readonly lead: string;
    readonly reload: string;
    readonly title: string;
  };

  readonly preview: {
    readonly code: string;
    readonly demo: (name: string) => string;
    readonly preview: string;
    readonly views: (heading?: string) => string;
  };

  readonly privacyChoices: {
    readonly allow: string;
    readonly applies: (domain: string) => string;
    readonly finding: string;
    readonly helps: string;
    readonly status: (allowed: boolean, mode: string) => string;
    readonly title: string;
  };

  readonly promo: {
    readonly type: string;
    readonly writes: (title: ReactNode) => ReactNode;
  };

  readonly props: {
    readonly caption: (component: string) => string;
    readonly default: string;
    readonly description: string;
    readonly label: (component: string) => string;
    readonly none: string;
    readonly prop: string;
    readonly required: string;
    readonly type: string;
    /** When only some sides of a union take a prop: another prop has one of `values`. */
    readonly when: (prop: string, values: ReadonlyArray<string>) => string;
  };

  readonly reference: {
    readonly api: string;
    readonly open: (tab: string) => string;
    readonly presets: string;
  };

  readonly releases: {
    readonly breaking: string;
    readonly changelog: string;
    readonly intro: (day: string, names: string) => string;
    readonly latest: (day: string) => string;
    readonly opens: string;
    readonly untagged: string;
  };

  readonly requirements: {
    readonly node: (version: string) => string;
    readonly peers: (names: string, count: number) => string;
    readonly typescript: (version: string) => string;
  };

  /** ⌘K, and the search fields that open it. */
  readonly search: {
    readonly again: string;
    readonly close: string;
    readonly describe: string;
    readonly failed: string;
    readonly failedHint: string;
    readonly groups: { readonly package: string; readonly page: string; readonly section: string };
    readonly hub: string;
    /** What each key of the footer row does. */
    readonly keys: {
      readonly close: string;
      readonly move: string;
      readonly open: string;
      readonly toggle: string;
    };
    readonly loading: string;
    readonly none: (query: string) => string;
    readonly results: (count: number) => string;
    readonly resultsList: string;
    readonly site: (site: string) => string;
    readonly tryHub: string;
    readonly trySite: string;
    /** The label on ui, whose pages are its components. */
    readonly ui: string;
  };

  readonly setup: {
    readonly component: string;
    readonly styles: string;
  };

  readonly specimen: {
    readonly direction: string;
    /** Goes on from the heading with the palette the demo is drawn in. */
    readonly inPalette: (palette: ReactNode) => ReactNode;
    readonly palette: string;
    readonly shows: (count: number, total: number) => string;
  };

  /** What the sites keep in a browser, as the privacy page lists it. */
  readonly storedItems: {
    readonly caption: (domain: string) => string;
    readonly heads: { readonly lasts: string; readonly name: string; readonly purpose: string; readonly where: string };
    readonly label: string;
    readonly lasts: {
      readonly appearance: (days: number) => string;
      readonly days: (days: number) => string;
      readonly fromChoice: (days: number) => string;
      readonly untilCleared: string;
      readonly untilClosed: string;
    };
    /** The regions whose law asks for consent first: a unit test holds them to the ones `@codefast/tracking` lists. */
    readonly optInRegions: string;
    readonly places: { readonly cookie: string; readonly local: string; readonly session: string };
    readonly purposes: {
      readonly appearance: string;
      readonly consent: string;
      readonly packageManager: string;
      readonly panels: string;
      readonly region: string;
      readonly reissue: string;
      readonly scroll: string;
      readonly sidebar: string;
    };
  };

  readonly table: {
    /** Names a table of keys, for `scrolls`. */
    readonly keys: string;
    /** Names a box that scrolls sideways, by what is in it. */
    readonly scrolls: (label: string) => string;
    readonly table: string;
  };

  readonly tabs: Readonly<Record<TabId, string>>;
}

/**
 * What only the site build says or looks for in one language, which no page loads. The rest of the words of a page's
 * Markdown are those of the page.
 *
 * @since 0.0.4
 */
export interface BuildMessages {
  /** Names the link to the gallery of components in a page's Markdown. */
  readonly categories: string;
  /** What a page heads the first column of a table of keys with, by which the table is known. */
  readonly key: string;
  /** Heads the list of a site's pages in `llms.txt`. */
  readonly pages: string;
  /** How to change the choice of analytics, cut around the name of the page and that of the footer's control. */
  readonly privacyChoices: readonly [before: string, page: string, between: string, after: string];
}
