import type { TagProps } from "@internal/docs-content/vocabulary";
import type { JSX, ReactNode } from "react";

import { API_PATH, apiCategoryId } from "#data/api-loader";
import { BUILDING_BLOCKS_CATEGORY } from "#data/component-catalog";
import { useMessages } from "#messages/context";
import { ArrowLink } from "#parts/arrow-link";
import { blockGroups } from "#site/package-facts";
import { ownPackageFacts } from "#site/site-config";
import { useSite } from "#site/site-context";
import { withInlineCode } from "#tags/feature";
import type { SectionParts } from "#tags/section";

/**
 * Props for {@link BuildingBlocks}.
 *
 * @since 0.0.1
 */
export interface BuildingBlocksProps extends TagProps<"BuildingBlocks"> {
  readonly children?: ReactNode;
}

function Column({ children, title }: { readonly children: ReactNode; readonly title: string }): JSX.Element {
  return (
    <div className="flex flex-col gap-2 border-t-2 border-foreground/15 pt-4">
      <h3 className="text-sm font-medium">{title}</h3>
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

/**
 * The building blocks a package exports beside its components, one column each: its hooks, its variant functions and
 * its primitives, counted and named from `package.json#exports`, then the page's note under them; nothing for a package
 * that exports none.
 *
 * @remarks
 * A page picks which hooks the column names (`hooks`, the rest counted) and the order of the primitives
 * (`primitives`); every name must be one the package exports, so a renamed export fails the build.
 */
function BuildingBlocksBody({ children, ...picks }: BuildingBlocksProps): JSX.Element | null {
  const own = ownPackageFacts(useSite().config.id);
  const messages = useMessages();
  const groups = own === undefined ? [] : blockGroups(own, picks, messages);

  if (groups.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-6">
        {groups.map(({ text, title }) => (
          <Column key={title} title={title}>
            {withInlineCode(text)}
          </Column>
        ))}
      </div>
      {children === undefined ? null : (
        <div className="text-sm text-muted-foreground [&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.875em] [&_p]:m-0">
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * The section header's link to the building blocks' group on the API overview, on a site with an API tab.
 */
function BuildingBlocksLink(): JSX.Element | null {
  const { config } = useSite();
  const { buildingBlocks } = useMessages();
  // The tab's own `url`, not `API_PATH`: a link typed as `/api` fails `tsc` in a site, like the hub, with no API route.
  const apiTab = config.tabs.find((tab) => tab.url === API_PATH);

  return apiTab === undefined ? null : (
    <ArrowLink className="text-sm" hash={apiCategoryId(BUILDING_BLOCKS_CATEGORY)} to={apiTab.url}>
      {buildingBlocks.title}
    </ArrowLink>
  );
}

/**
 * The building blocks a package exports beside its components, with a link to their group on the API overview in the
 * section's header.
 *
 * @since 0.0.1
 */
export const BuildingBlocks: ((props: BuildingBlocksProps) => JSX.Element | null) & SectionParts = Object.assign(
  BuildingBlocksBody,
  {
    headerEnd: BuildingBlocksLink,
  },
);
