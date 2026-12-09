import * as z from "zod";

/**
 * A demo's name: the basename of its file under `docs/demos/`, in kebab-case.
 */
export const demoName: z.ZodString = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "a kebab-case demo file name");

/**
 * An example's name: its folder under the package's `examples/`, numbered and in kebab-case.
 */
export const exampleName: z.ZodString = z
  .string()
  .regex(/^\d+-[a-z0-9]+(?:-[a-z0-9]+)*$/, "an example folder name, such as 01-basic-tokens");

/**
 * The props each tag accepts as a page writes them.
 *
 * @remarks
 * The guard validates props but compiles them unchanged, so a prop with a default stays optional here and the component
 * applies the default: `Callout` is a note, `ComponentPreview` centers, `InstallCommand` is not a dev dependency.
 */
export interface TagPropsMap {
  Callout: { title?: string | undefined; type?: "danger" | "note" | "tip" | "warning" | undefined };
  ComponentPreview: { align?: "center" | "start" | undefined; name: string };
  ComponentSource: { name: string; title?: string | undefined };
  Example: { name: string; region?: string | undefined };
  Feature: { description: string; href?: string | undefined; title: string };
  FeatureGrid: Record<string, never>;
  InstallCommand: { dev?: boolean | undefined; package: string };
  SectionIndex: Record<string, never>;
  Steps: Record<string, never>;
}

/**
 * The name of a tag in the vocabulary.
 */
export type TagName = keyof TagPropsMap;

/**
 * The props of a tag as a page writes them.
 */
export type TagProps<Name extends TagName> = TagPropsMap[Name];

/**
 * What a tag may hold between its opening and closing tags.
 *
 * - `none`: the tag is self-closing.
 * - `markdown`: prose, lists, code fences and the other tags the vocabulary allows.
 * - an array: only those tags, one per block line.
 */
export type TagChildren = "markdown" | "none" | ReadonlyArray<TagName>;

/**
 * One entry of the vocabulary: the props a page may write and what the tag may contain.
 */
export interface TagDefinition<Props> {
  readonly children: TagChildren;
  readonly parent?: TagName | undefined;
  /** Validates the authored props; its input type is the tag's props. */
  readonly props: z.ZodType<unknown, Props>;
}

/**
 * The one tag vocabulary every docs page is written in; the guard rejects anything else.
 */
export const vocabulary: { readonly [Name in TagName]: TagDefinition<TagPropsMap[Name]> } = {
  Callout: {
    children: "markdown",
    props: z.strictObject({
      title: z.string().min(1).optional(),
      type: z.enum(["note", "tip", "warning", "danger"]).default("note"),
    }),
  },
  ComponentPreview: {
    children: "none",
    props: z.strictObject({
      align: z.enum(["center", "start"]).default("center"),
      name: demoName,
    }),
  },
  ComponentSource: {
    children: "none",
    props: z.strictObject({
      name: demoName,
      title: z.string().min(1).optional(),
    }),
  },
  Example: {
    children: "none",
    props: z.strictObject({
      name: exampleName,
      region: z
        .string()
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "a kebab-case region name")
        .optional(),
    }),
  },
  Feature: {
    children: "none",
    parent: "FeatureGrid",
    props: z.strictObject({
      description: z.string().min(1),
      href: z
        .string()
        .regex(/^\/(?!\/)/, "a path on this site: one leading `/`, never `//`")
        .optional(),
      title: z.string().min(1),
    }),
  },
  FeatureGrid: {
    children: ["Feature"],
    props: z.strictObject({}),
  },
  InstallCommand: {
    children: "none",
    props: z.strictObject({
      dev: z.boolean().default(false),
      package: z.string().regex(/^(?:@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*$/, "an npm package name"),
    }),
  },
  SectionIndex: {
    children: "none",
    props: z.strictObject({}),
  },
  Steps: {
    children: "markdown",
    props: z.strictObject({}),
  },
};

/**
 * One file of an example's code as a page shows it.
 */
export interface ExampleFile {
  readonly code: string;
  /** The file's path inside the example's folder, such as `main.ts` or `composition/bootstrap.ts`. */
  readonly path: string;
}

/**
 * Props the compiler adds to a tag at build time; a page never writes them.
 */
export interface InjectedTagProps {
  ComponentPreview: { code: string };
  ComponentSource: { code: string; path: string };
  /**
   * `files` is the example's code, its entry first; `path` is the example's folder and `readme` its walkthrough, both
   * from the repository root.
   */
  Example: { files: ReadonlyArray<ExampleFile>; output: string; path: string; readme?: string | undefined };
}

/**
 * The tags whose `name` prop must match a file under `docs/demos/`.
 */
export const DEMO_TAGS: ReadonlyArray<TagName> = ["ComponentPreview", "ComponentSource"];

/**
 * Narrows a JSX element name to a tag of the vocabulary.
 */
export function isTagName(name: string | null | undefined): name is TagName {
  return name !== null && name !== undefined && Object.hasOwn(vocabulary, name);
}
