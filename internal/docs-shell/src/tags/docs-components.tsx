import { Kbd } from "@codefast/ui/kbd";
import type { DocsTagName } from "@internal/docs-content/vocabulary";
import type { MDXComponents } from "mdx/types";
import type { ComponentProps, JSX } from "react";

import { useMessages } from "#messages/context";
import { Pre } from "#parts/code/code-block";
import { ExternalLinkLabel } from "#parts/external-link-label";
import { ScrollRegion } from "#parts/scroll-region";
import { SiteLink } from "#parts/site-link";
import { Anatomy } from "#tags/anatomy";
import { Callout } from "#tags/callout";
import { Chain, ChainLink } from "#tags/chain";
import { ComponentPreview } from "#tags/component-preview";
import { ComponentSource } from "#tags/component-source";
import { Demo } from "#tags/demo";
import { Example } from "#tags/example";
import { Feature } from "#tags/feature";
import { FeatureGrid } from "#tags/feature-grid";
import { InstallCommand } from "#tags/install-command";
import { PageLink } from "#tags/page-link";
import { Props } from "#tags/props";
import { Related } from "#tags/related";
import { SectionIndex } from "#tags/section-index";
import { Steps } from "#tags/steps";
import type { TagComponents } from "#tags/tag-components";

const tagComponents: TagComponents<DocsTagName> = {
  Anatomy,
  Callout,
  Chain,
  ChainLink,
  ComponentPreview,
  ComponentSource,
  Demo,
  Example,
  Feature,
  FeatureGrid,
  InstallCommand,
  PageLink,
  Props,
  Related,
  SectionIndex,
  Steps,
};

function Anchor({ children, className, href = "", ...props }: ComponentProps<"a">): JSX.Element {
  // A path on this site navigates on the client; another site gets the same arrow every external link carries.
  if (href.startsWith("/") && !href.startsWith("//")) {
    return (
      <SiteLink className={className} to={href}>
        {children}
      </SiteLink>
    );
  }

  if (href.startsWith("#")) {
    return (
      <a className={className} href={href} {...props}>
        {children}
      </a>
    );
  }

  return (
    <a className={className} href={href} {...props}>
      {children}
      <ExternalLinkLabel />
    </a>
  );
}

interface TableProps extends ComponentProps<"table"> {
  /** Set by the compiler on a table of keys. */
  readonly "data-keys"?: string;
}

function Table({ children, ...props }: TableProps): JSX.Element {
  const { table } = useMessages();
  const isOfKeys = props["data-keys"] !== undefined;

  return (
    <ScrollRegion
      as="section"
      aria-label={table.scrolls(isOfKeys ? table.keys : table.table)}
      className="overflow-x-auto rounded-xl border border-border"
    >
      <table
        className="w-full text-sm [&_td]:min-w-35 [&_td]:border-t [&_td]:border-border [&_td]:px-4 [&_td]:py-2.5 [&_td]:align-top [&_td_code]:whitespace-nowrap [&_td:has(>kbd)]:whitespace-nowrap [&_th]:min-w-35 [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-start [&_th]:font-medium [&_th]:whitespace-nowrap"
        {...props}
      >
        {isOfKeys ? <caption className="sr-only">{table.keys}</caption> : null}
        {children}
      </table>
    </ScrollRegion>
  );
}

/**
 * What a docs page is rendered with: the tags any page may hold, plus the Markdown elements the shell styles.
 *
 * @since 0.0.1
 */
export const docsComponents: MDXComponents = {
  ...tagComponents,
  a: Anchor,
  kbd: Kbd,
  pre: Pre,
  table: Table,
};
