import { Kbd } from "@codefast/ui/kbd";
import type { InjectedTagProps, TagName, TagProps } from "@internal/docs-content/vocabulary";
import type { MDXComponents } from "mdx/types";
import type { ComponentProps, ComponentType, JSX, ReactNode } from "react";

import { Pre } from "#components/code/code-block";
import { ExternalLinkLabel } from "#components/external-link-label";
import { ScrollRegion } from "#components/scroll-region";
import { SiteLink } from "#components/site-link";
import { Anatomy } from "#tags/anatomy";
import { ApiCategories } from "#tags/api-categories";
import { Baseline } from "#tags/baseline";
import { Download, Downloads, MarkColors, MarkSpecimen, ThemeToken, ThemeTokens, TypeSpecimen } from "#tags/brand";
import { BuildingBlocks } from "#tags/building-blocks";
import { Callout } from "#tags/callout";
import { Chain, ChainLink } from "#tags/chain";
import { ComponentPreview } from "#tags/component-preview";
import { ComponentSource } from "#tags/component-source";
import { ConsentFigure } from "#tags/consent-figure";
import { Demo } from "#tags/demo";
import { Example } from "#tags/example";
import { Feature } from "#tags/feature";
import { FeatureGrid } from "#tags/feature-grid";
import { Fit } from "#tags/fit";
import { Action, Hero } from "#tags/hero";
import { InstallCommand } from "#tags/install-command";
import { PackageGrid } from "#tags/package-grid";
import { PackageMap } from "#tags/package-map";
import { PageLink } from "#tags/page-link";
import { Path, PathPage, Paths } from "#tags/paths";
import { PrivacyChoices } from "#tags/privacy-choices";
import { Promo } from "#tags/promo";
import { Props } from "#tags/props";
import { Reference, Requirements } from "#tags/reference";
import { Related } from "#tags/related";
import { LatestRelease, ReleaseList } from "#tags/releases";
import { Section } from "#tags/section";
import { SectionIndex } from "#tags/section-index";
import { Setup } from "#tags/setup";
import { Specimen } from "#tags/specimen";
import { Steps } from "#tags/steps";
import { StoredItems } from "#tags/stored-items";

type Injected<Name extends TagName> = Name extends keyof InjectedTagProps ? InjectedTagProps[Name] : unknown;

/**
 * One component per vocabulary tag, typed so `tsc` fails on a missing tag or a prop the vocabulary does not declare.
 *
 * @since 0.0.1
 */
export type TagComponents = {
  readonly [Name in TagName]: ComponentType<TagProps<Name> & Injected<Name> & { readonly children?: ReactNode }>;
};

/**
 * The components that render each vocabulary tag.
 *
 * @since 0.0.1
 */
export const tagComponents: TagComponents = {
  Action,
  Anatomy,
  ApiCategories,
  Baseline,
  BuildingBlocks,
  Callout,
  Chain,
  ChainLink,
  ComponentPreview,
  ComponentSource,
  ConsentFigure,
  Demo,
  Download,
  Downloads,
  Example,
  Feature,
  FeatureGrid,
  Fit,
  Hero,
  InstallCommand,
  LatestRelease,
  MarkColors,
  MarkSpecimen,
  PackageGrid,
  PackageMap,
  PageLink,
  Path,
  PathPage,
  Paths,
  PrivacyChoices,
  Promo,
  Props,
  Reference,
  Related,
  ReleaseList,
  Requirements,
  Section,
  SectionIndex,
  Setup,
  Specimen,
  Steps,
  StoredItems,
  ThemeToken,
  ThemeTokens,
  TypeSpecimen,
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

function Table(props: TableProps): JSX.Element {
  return (
    <ScrollRegion
      as="section"
      aria-label={props["data-keys"] === undefined ? "Table, scrolls sideways" : "Keyboard, scrolls sideways"}
      className="not-prose overflow-x-auto rounded-xl border border-border"
    >
      <table
        className="w-full text-sm [&_td]:min-w-35 [&_td]:border-t [&_td]:border-border [&_td]:px-4 [&_td]:py-2.5 [&_td]:align-top [&_td_code]:whitespace-nowrap [&_td:has(>kbd)]:whitespace-nowrap [&_th]:min-w-35 [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-start [&_th]:font-medium [&_th]:whitespace-nowrap"
        {...props}
      />
    </ScrollRegion>
  );
}

/**
 * Everything a compiled page is rendered with: the tag components plus the Markdown elements the shell styles.
 *
 * @since 0.0.1
 */
export const mdxComponents: MDXComponents = {
  ...tagComponents,
  a: Anchor,
  kbd: Kbd,
  pre: Pre,
  table: Table,
};
