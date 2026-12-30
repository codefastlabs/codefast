import * as z from "zod";

/**
 * A demo's name: the basename of its file under `docs/demos/`, in kebab-case.
 *
 * @since 0.0.1
 */
export const demoName: z.ZodString = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "a kebab-case demo file name");

/**
 * An example's name: its folder under the package's `examples/`, numbered and in kebab-case.
 *
 * @since 0.0.1
 */
export const exampleName: z.ZodString = z
  .string()
  .regex(/^\d+-[a-z0-9]+(?:-[a-z0-9]+)*$/, "an example folder name, such as 01-basic-tokens");

/**
 * A region's name: what a `// #region` marker in a shown file names, in kebab-case.
 */
const regionName: z.ZodString = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "a kebab-case region name");

/**
 * A path on this site: one leading `/`, never `//`.
 */
const sitePath: z.ZodString = z.string().regex(/^\/(?!\/)/, "a path on this site: one leading `/`, never `//`");

/**
 * The props a page picks of each part, such as `Accordion: type, collapsible; AccordionItem: value`. A part can declare
 * an `aria-label` of its own, so a prop's name may hold a hyphen.
 */
const propsPick: z.ZodString = z
  .string()
  .regex(
    /^\w+:\s*[\w-]+(?:,\s*[\w-]+)*(?:;\s*\w+:\s*[\w-]+(?:,\s*[\w-]+)*)*$/,
    "parts with their props, such as `Accordion: type, value; AccordionItem: disabled`",
  );

/**
 * The props of the tags any page may hold, as a page writes them.
 *
 * @remarks
 * A `FeatureGrid` of `rows` is one card with a row a feature, and one of `panels` sets each on a quiet fill. A `Demo`
 * runs one in place, with no frame of its own, beside the source of the demo file its `source` names.
 *
 * A `ComponentPreview` with a `frame` runs its demo in a page of its own, of that height, so an overlay can be open from
 * the start without locking the page or taking its focus.
 *
 * A `Chain` holds what needs what, in order, and its `caption` says what the arrows mean; `tone` marks the one
 * `ChainLink` at fault or picked, and its note says why.
 *
 * An `Anatomy` holds the nested list of a component's parts; `write` says which of them a reader writes and `renders`
 * what the component draws on its own. A `PageLink` is a link on a line of its own, such as the one to a component's API
 * page. A `Props` draws the props a component page `pick`s, part by part, each with its type, default and description
 * from the package's API reference; a prop every HTML element takes is not in the reference, so it cannot be picked. A
 * `Related` holds a list of links to component pages, drawn as cards, each with the reason to read it that the list
 * gives after the link.
 *
 * @since 0.0.1
 */
export interface DocsTagPropsMap {
  Anatomy: { renders?: string | undefined; write: string };
  Callout: { title?: string | undefined; type?: "note" | "warning" | undefined };
  Chain: { caption: string };
  ChainLink: { name: string; note: string; tone?: "fault" | "picked" | undefined };
  ComponentPreview: {
    align?: "center" | "start" | undefined;
    frame?: "lg" | "md" | "sm" | undefined;
    name: string;
  };
  ComponentSource: { name: string; region?: string | undefined; title?: string | undefined };
  Demo: { name: string; source?: string | undefined };
  Example: { name: string; region?: string | undefined };
  Feature: {
    description: string;
    eyebrow?: string | undefined;
    href?: string | undefined;
    problem?: string | undefined;
    title: string;
  };
  FeatureGrid: { variant?: "cards" | "list" | "pairs" | "panels" | "rows" | undefined };
  InstallCommand: { dev?: boolean | undefined; package: string };
  PageLink: { href: string; label: string };
  Props: { pick: string };
  Related: Record<string, never>;
  SectionIndex: Record<string, never>;
  Steps: Record<string, never>;
}

/**
 * The props of the home tags, which only a home or a standalone page holds, as a page writes them.
 *
 * @remarks
 * They lay out a site's home: a `Hero`, then `Section`s. The package tags (`PackageGrid`, `ReleaseList`,
 * `LatestRelease`, `Baseline`, `Requirements`, `Setup`, `BuildingBlocks`, `ApiCategories`) and the brand tags
 * (`MarkSpecimen`, `MarkColors`, `ThemeTokens`) take no copy: they draw data the shell reads at build time. A page may
 * only pick among that data: which hooks and in what order `BuildingBlocks` names, which pages each `ApiCategories` card
 * names, and the note `BuildingBlocks` closes on. A `Specimen` frames a demo with the package's palettes and a
 * reading-direction switch. A `ConsentFigure` pictures the shell's own consent banner, with nothing to press.
 *
 * A `Path` is one way in: who it is for, then the `PathPage`s to read in order, each a page of the site by its path or a
 * page of another site by its address.
 *
 * `Names` holds a `Name` for each thing the project calls by name: how to `write` it, what to `use` it for, and the
 * spelling to `avoid`. A name in backticks is one of code.
 *
 * The privacy tags take no copy either: `PrivacyChoices` is the visitor's own switch over analytics on every site, and
 * `StoredItems` lists what the sites keep in a browser, then the note it holds.
 *
 * A `Fit` holds level-3 headings, each with a list under it: when a package suits a project, and when another serves it
 * better.
 *
 * @since 0.0.1
 */
export interface HomeTagPropsMap {
  Action: { href: string; label: string; variant?: "outline" | "primary" | undefined };
  ApiCategories: { examples?: string | undefined };
  Baseline: Record<string, never>;
  BuildingBlocks: { hooks?: string | undefined; primitives?: string | undefined };
  ConsentFigure: Record<string, never>;
  Fit: Record<string, never>;
  Hero: Record<string, never>;
  LatestRelease: Record<string, never>;
  MarkColors: Record<string, never>;
  MarkSpecimen: { variant?: "lockup" | "mark" | "space" | undefined };
  Name: { avoid: string; use: string; write: string };
  Names: Record<string, never>;
  PackageGrid: Record<string, never>;
  Path: { description: string; title: string };
  PathPage: { href: string; label?: string | undefined };
  Paths: { intro?: string | undefined };
  PrivacyChoices: Record<string, never>;
  Promo: {
    eyebrow: string;
    href: string;
    label: string;
    lang?: string | undefined;
    result?: string | undefined;
    sample?: string | undefined;
    title: string;
  };
  Reference: { description: string };
  ReleaseList: Record<string, never>;
  Requirements: Record<string, never>;
  Section: { href?: string | undefined; label?: string | undefined; title: string };
  Setup: Record<string, never>;
  Specimen: { name: string };
  StoredItems: Record<string, never>;
  ThemeToken: { name: string; role: string };
  ThemeTokens: Record<string, never>;
  TypeSpecimen: { family: string };
}

/**
 * The props each tag accepts as a page writes them.
 *
 * @remarks
 * The guard checks the props and compiles them unchanged, so a default is the component's own.
 *
 * @since 0.0.1
 */
export interface TagPropsMap extends DocsTagPropsMap, HomeTagPropsMap {}

/**
 * The name of a tag any page may hold.
 *
 * @since 0.0.1
 */
export type DocsTagName = keyof DocsTagPropsMap;

/**
 * The name of a tag only a home or a standalone page holds.
 *
 * @since 0.0.1
 */
export type HomeTagName = keyof HomeTagPropsMap;

/**
 * The name of a tag in the vocabulary.
 *
 * @since 0.0.1
 */
export type TagName = keyof TagPropsMap;

/**
 * The props of a tag as a page writes them.
 *
 * @since 0.0.1
 */
export type TagProps<Name extends TagName> = TagPropsMap[Name];

/**
 * What a tag may hold between its opening and closing tags.
 *
 * - `none`: the tag is self-closing.
 * - `markdown`: prose, lists, code fences and the other tags the vocabulary allows.
 * - an array: only those tags, one per block line.
 *
 * @since 0.0.1
 */
export type TagChildren = "markdown" | "none" | ReadonlyArray<TagName>;

/**
 * One entry of the vocabulary: the props a page may write and what the tag may contain.
 *
 * @since 0.0.1
 */
export interface TagDefinition<Props> {
  readonly children: TagChildren;
  /** The level of the heading the tag draws, from which the page's own headings go on. */
  readonly heading?: 2 | 3 | undefined;
  /** Set on a tag only a home or a standalone page holds. */
  readonly home?: true | undefined;
  readonly parent?: TagName | undefined;
  /** Validates the authored props; its input type is the tag's props. */
  readonly props: z.ZodType<unknown, Props>;
  /** The props that hold words for a reader, which a translation writes in its language; any other stays as it is. */
  readonly words?: ReadonlyArray<string & keyof Props> | undefined;
}

const PACKAGE_NAME = /^(?:@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*$/;

/** The mark each tag's type asks for, so the guard and the types agree on which tags only a home holds. */
type HomeMark<Name extends TagName> = Name extends HomeTagName
  ? { readonly home: true }
  : { readonly home?: undefined };

type Vocabulary = { readonly [Name in TagName]: HomeMark<Name> & TagDefinition<TagPropsMap[Name]> };

/** `true` only for the same type, prop for prop: an optional prop that one side lacks makes the two differ. */
type Same<Left, Right> =
  (<Probe>() => Probe extends Left ? 1 : 2) extends <Probe>() => Probe extends Right ? 1 : 2 ? true : false;

/**
 * Takes the tags only when the schema of each accepts its type in {@link TagPropsMap} and nothing else. The type of the
 * vocabulary alone would let a schema lack an optional prop or a value, or have one that no component reads.
 */
function sameAsTypes<Tags extends Vocabulary>(
  tags: Tags & {
    readonly [Name in TagName]: Same<z.input<Tags[Name]["props"]>, TagPropsMap[Name]> extends true
      ? unknown
      : `The schema of <${Name}> differs from its type`;
  },
): Vocabulary {
  return tags;
}

/**
 * The one tag vocabulary every docs page is written in; the guard rejects anything else.
 *
 * @since 0.0.1
 */
export const vocabulary: Vocabulary = sameAsTypes({
  Action: {
    children: "none",
    home: true,
    props: z.strictObject({
      href: z.string().regex(/^(?:\/(?!\/)|#|https:\/\/)/, "a path on this site, a #fragment or an https URL"),
      label: z.string().min(1),
      variant: z.enum(["primary", "outline"]).optional(),
    }),
    words: ["label"],
  },
  Anatomy: {
    children: "markdown",
    props: z.strictObject({ renders: z.string().min(1).optional(), write: z.string().min(1) }),
    words: ["renders", "write"],
  },
  ApiCategories: { children: "none", home: true, props: z.strictObject({ examples: z.string().min(1).optional() }) },
  Baseline: { children: "none", home: true, props: z.strictObject({}) },
  BuildingBlocks: {
    children: "markdown",
    heading: 3,
    home: true,
    props: z.strictObject({ hooks: z.string().min(1).optional(), primitives: z.string().min(1).optional() }),
  },
  Callout: {
    children: "markdown",
    props: z.strictObject({
      title: z.string().min(1).optional(),
      type: z.enum(["note", "warning"]).optional(),
    }),
    words: ["title"],
  },
  Chain: { children: ["ChainLink"], props: z.strictObject({ caption: z.string().min(1) }), words: ["caption"] },
  ChainLink: {
    children: "none",
    parent: "Chain",
    props: z.strictObject({
      name: z.string().min(1),
      note: z.string().min(1),
      tone: z.enum(["fault", "picked"]).optional(),
    }),
    words: ["name", "note"],
  },
  ComponentPreview: {
    children: "none",
    props: z.strictObject({
      align: z.enum(["center", "start"]).optional(),
      frame: z.enum(["sm", "md", "lg"]).optional(),
      name: demoName,
    }),
  },
  ComponentSource: {
    children: "none",
    props: z.strictObject({
      name: demoName,
      region: regionName.optional(),
      title: z.string().min(1).optional(),
    }),
    words: ["title"],
  },
  ConsentFigure: { children: "none", home: true, props: z.strictObject({}) },
  Demo: {
    children: "none",
    props: z.strictObject({ name: demoName, source: demoName.optional() }),
  },
  Example: {
    children: "none",
    props: z.strictObject({
      name: exampleName,
      region: regionName.optional(),
    }),
  },
  Feature: {
    children: "none",
    parent: "FeatureGrid",
    props: z.strictObject({
      description: z.string().min(1),
      eyebrow: z.string().min(1).optional(),
      href: sitePath.optional(),
      problem: z.string().min(1).optional(),
      title: z.string().min(1),
    }),
    words: ["description", "eyebrow", "problem", "title"],
  },
  FeatureGrid: {
    children: ["Feature"],
    props: z.strictObject({ variant: z.enum(["cards", "list", "pairs", "panels", "rows"]).optional() }),
  },
  Fit: { children: "markdown", home: true, props: z.strictObject({}) },
  Hero: { children: "markdown", home: true, props: z.strictObject({}) },
  InstallCommand: {
    children: "none",
    props: z.strictObject({
      dev: z.boolean().optional(),
      package: z
        .string()
        .refine(
          (value) => value.split(" ").every((name) => PACKAGE_NAME.test(name)),
          "npm package names, one space apart",
        ),
    }),
  },
  LatestRelease: { children: "none", home: true, props: z.strictObject({}) },
  MarkColors: { children: "none", home: true, props: z.strictObject({}) },
  MarkSpecimen: {
    children: "none",
    home: true,
    props: z.strictObject({ variant: z.enum(["lockup", "mark", "space"]).optional() }),
  },
  Name: {
    children: "none",
    home: true,
    parent: "Names",
    props: z.strictObject({ avoid: z.string().min(1), use: z.string().min(1), write: z.string().min(1) }),
    words: ["use"],
  },
  Names: { children: ["Name"], home: true, props: z.strictObject({}) },
  PackageGrid: { children: "none", heading: 3, home: true, props: z.strictObject({}) },
  PageLink: { children: "none", props: z.strictObject({ href: sitePath, label: z.string().min(1) }), words: ["label"] },
  Path: {
    children: ["PathPage"],
    heading: 3,
    home: true,
    parent: "Paths",
    props: z.strictObject({ description: z.string().min(1), title: z.string().min(1) }),
    words: ["description", "title"],
  },
  PathPage: {
    children: "none",
    home: true,
    parent: "Path",
    props: z.strictObject({
      href: z.string().regex(/^(?:\/(?!\/)|https:\/\/)/, "a path on this site or an https URL"),
      label: z.string().min(1).optional(),
    }),
    words: ["label"],
  },
  Paths: {
    children: ["Path"],
    home: true,
    props: z.strictObject({ intro: z.string().min(1).optional() }),
    words: ["intro"],
  },
  PrivacyChoices: { children: "none", heading: 2, home: true, props: z.strictObject({}) },
  Promo: {
    children: "markdown",
    heading: 2,
    home: true,
    props: z.strictObject({
      eyebrow: z.string().min(1),
      href: z.url({ protocol: /^https$/ }),
      label: z.string().min(1),
      lang: z
        .string()
        .regex(/^[a-z]{2,3}(?:-[A-Za-z0-9]+)*$/, "a BCP 47 language tag")
        .optional(),
      result: z.string().min(1).optional(),
      sample: z.string().min(1).optional(),
      title: z.string().min(1),
    }),
    words: ["eyebrow", "label", "title"],
  },
  Props: { children: "none", props: z.strictObject({ pick: propsPick }) },
  Reference: {
    children: "none",
    home: true,
    props: z.strictObject({ description: z.string().min(1) }),
    words: ["description"],
  },
  Related: { children: "markdown", props: z.strictObject({}) },
  ReleaseList: { children: "none", home: true, props: z.strictObject({}) },
  Requirements: { children: "none", home: true, props: z.strictObject({}) },
  Section: {
    children: "markdown",
    heading: 2,
    home: true,
    props: z.strictObject({
      href: sitePath.optional(),
      label: z.string().min(1).optional(),
      title: z.string().min(1),
    }),
    words: ["label", "title"],
  },
  SectionIndex: {
    children: "none",
    heading: 2,
    props: z.strictObject({}),
  },
  Setup: { children: "none", home: true, props: z.strictObject({}) },
  Specimen: { children: "none", heading: 2, home: true, props: z.strictObject({ name: demoName }) },
  Steps: {
    children: "markdown",
    props: z.strictObject({}),
  },
  StoredItems: { children: "markdown", home: true, props: z.strictObject({}) },
  ThemeToken: {
    children: "none",
    home: true,
    parent: "ThemeTokens",
    props: z.strictObject({
      name: z.string().regex(/^[a-z]+(?:-[a-z]+)*$/, "a theme token without its leading --, such as primary"),
      role: z.string().min(1),
    }),
    words: ["role"],
  },
  ThemeTokens: { children: ["ThemeToken"], home: true, props: z.strictObject({}) },
  TypeSpecimen: { children: "markdown", home: true, props: z.strictObject({ family: z.string().min(1) }) },
});

/**
 * One region of a demo file as a page shows it.
 *
 * @since 0.0.1
 */
export interface ShownRegion {
  readonly code: string;
  readonly name: string;
}

/**
 * One file of an example's code as a page shows it.
 *
 * @since 0.0.1
 */
export interface ExampleFile {
  readonly code: string;
  /** The file's path inside the example's folder, such as `main.ts` or `composition/bootstrap.ts`. */
  readonly path: string;
}

/**
 * One component a `Related` tag links: its page, its first demo, which draws its card's thumbnail, and `reason`, why a
 * reader would open it, as a sentence with its code in backticks.
 *
 * @since 0.0.1
 */
export interface RelatedPage {
  readonly demo: string;
  readonly href: string;
  readonly reason: string;
  readonly title: string;
}

/**
 * One thing the sites keep in a visitor's browser, as `StoredItems` lists it: its name, where it is kept, how long it
 * lasts and what it is for.
 *
 * @since 0.0.3
 */
export interface StoredItem {
  readonly lasts: string;
  readonly name: string;
  readonly purpose: string;
  readonly where: string;
}

/**
 * Props the compiler adds to a tag at build time; a page never writes them.
 *
 * @since 0.0.1
 */
export interface InjectedTagProps {
  /** `heading` is the text of the heading the preview sits under, when there is one. */
  ComponentPreview: { code: string; heading?: string | undefined };
  ComponentSource: { code: string; path: string };
  /**
   * The `source` demo file's code and its path from the repository root, when the tag names one, and each region it
   * marks, in file order.
   */
  Demo: { code?: string | undefined; path?: string | undefined; regions?: ReadonlyArray<ShownRegion> | undefined };
  /**
   * `files` is the example's code, its entry first; `path` is the example's folder and `readme` its walkthrough, both
   * from the repository root; `run` runs it in its package's folder; `quoted` marks a page other than the example's own,
   * which quotes its entry's code.
   */
  Example: {
    files: ReadonlyArray<ExampleFile>;
    output: string;
    path: string;
    quoted?: boolean | undefined;
    readme?: string | undefined;
    run: string;
  };
  /** The components the tag's list links, in order. */
  Related: { pages: ReadonlyArray<RelatedPage> };
  /** The id of the section's heading: its title as GitHub slugs it, or that of the English page it translates. */
  Section: { id: string };
}

/**
 * The tags whose `name` prop must match a file under `docs/demos/`.
 *
 * @since 0.0.1
 */
export const DEMO_TAGS: ReadonlyArray<TagName> = ["ComponentPreview", "ComponentSource", "Demo", "Specimen"];

/**
 * The tags that render their demo as a component, so a route loads its module with the page; `ComponentSource` only
 * shows a file's code.
 *
 * @since 0.0.1
 */
export const RENDERED_DEMO_TAGS: ReadonlyArray<TagName> = ["ComponentPreview", "Demo", "Specimen"];

/**
 * Narrows a JSX element name to a tag of the vocabulary.
 *
 * @since 0.0.1
 */
export function isTagName(name: string | null | undefined): name is TagName {
  return name !== null && name !== undefined && Object.hasOwn(vocabulary, name);
}
