/** Picks the props a component page shows from the page's API reference: the page names them, the reference says the rest. */

import type { ApiInline, ApiMember, ApiPage } from "#model";

/**
 * One picked prop: what the reference says of it, and the line that describes it.
 *
 * @since 0.0.0
 */
export interface PickedProp extends Pick<ApiMember, "condition" | "defaultValue" | "name" | "optional" | "type"> {
  /** The first paragraph of the prop's description; a library may write several, and the API page has them all. */
  readonly line: ReadonlyArray<ApiInline>;
}

/**
 * A part of a component with the props a page picks of it.
 *
 * @since 0.0.0
 */
export interface PickedPart {
  readonly name: string;
  readonly props: ReadonlyArray<PickedProp>;
}

/**
 * The props a page picks, part by part and in its order, written `Accordion: type, value; AccordionItem: disabled`.
 *
 * @throws Error naming a part the reference lacks, a prop the part's type does not list, which an HTML attribute never
 * is, or a prop with no description.
 *
 * @since 0.0.0
 */
export function pickProps(page: Pick<ApiPage, "slug" | "symbols">, pick: string): ReadonlyArray<PickedPart> {
  return pick.split(";").map((entry) => {
    const [part = "", names = ""] = entry.split(":").map((text) => text.trim());
    const type = page.symbols.find(({ name }) => name === `${part}Props`);

    if (type === undefined || !page.symbols.some(({ name }) => name === part)) {
      throw new Error(`Props pick: the API page "${page.slug}" has no part "${part}" with a "${part}Props" type`);
    }

    return {
      name: part,
      props: names.split(",").map((text) => {
        const name = text.trim();
        const member = type.members.find((candidate) => candidate.name === name);

        if (member === undefined) {
          throw new Error(`Props pick: "${type.name}" lists no prop "${name}" of its own or of its library`);
        }

        const line = member.summary.find((block) => block.kind === "paragraph")?.content;

        if (line === undefined) {
          throw new Error(
            `Props pick: "${type.name}.${name}" has no description; write one on the part's own props, or in the outline's "libraryProps"`,
          );
        }

        const { condition, defaultValue, optional, type: propType } = member;

        return { condition, defaultValue, line, name, optional, type: propType };
      }),
    };
  });
}

/**
 * Whether a table of members has a default to show; without one its column says nothing.
 *
 * @since 0.0.0
 */
export function hasDefaults(members: ReadonlyArray<Pick<ApiMember, "defaultValue">>): boolean {
  return members.some(({ defaultValue }) => defaultValue !== undefined);
}
