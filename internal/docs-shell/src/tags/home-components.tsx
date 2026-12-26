import type { HomeTagName } from "@internal/docs-content/vocabulary";
import type { MDXComponents } from "mdx/types";

import { ApiCategories } from "#tags/api-categories";
import { Baseline } from "#tags/baseline";
import { Download, Downloads, MarkColors, MarkSpecimen, ThemeToken, ThemeTokens, TypeSpecimen } from "#tags/brand";
import { BuildingBlocks } from "#tags/building-blocks";
import { ConsentFigure } from "#tags/consent-figure";
import { docsComponents } from "#tags/docs-components";
import { Fit } from "#tags/fit";
import { Action, Hero } from "#tags/hero";
import { PackageGrid } from "#tags/package-grid";
import { PackageMap } from "#tags/package-map";
import { Path, PathPage, Paths } from "#tags/paths";
import { PrivacyChoices } from "#tags/privacy-choices";
import { Promo } from "#tags/promo";
import { Reference, Requirements } from "#tags/reference";
import { LatestRelease, ReleaseList } from "#tags/releases";
import { Section } from "#tags/section";
import { Setup } from "#tags/setup";
import { Specimen } from "#tags/specimen";
import { StoredItems } from "#tags/stored-items";
import type { TagComponents } from "#tags/tag-components";

const tagComponents: TagComponents<HomeTagName> = {
  Action,
  ApiCategories,
  Baseline,
  BuildingBlocks,
  ConsentFigure,
  Download,
  Downloads,
  Fit,
  Hero,
  LatestRelease,
  MarkColors,
  MarkSpecimen,
  PackageGrid,
  PackageMap,
  Path,
  PathPage,
  Paths,
  PrivacyChoices,
  Promo,
  Reference,
  ReleaseList,
  Requirements,
  Section,
  Setup,
  Specimen,
  StoredItems,
  ThemeToken,
  ThemeTokens,
  TypeSpecimen,
};

/**
 * What a home or a standalone page is rendered with: the home tags, plus all a docs page has.
 *
 * @remarks
 * A module of its own, which only those pages import, so a docs page does not load the home tags.
 *
 * @since 0.0.1
 */
export const homeComponents: MDXComponents = { ...docsComponents, ...tagComponents };
