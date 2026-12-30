/** What the tags that draw facts say in the Markdown of a page, from the functions that the page draws them with. */

import { readFileSync } from "node:fs";
import path from "node:path";

import type { DataTags, LlmsTxtPackage } from "@internal/docs-content/markdown";
import {
  bulletList,
  codeBlock,
  inlineCodeOf,
  link,
  paragraph,
  strong,
  text,
  textWithCode,
} from "@internal/docs-content/nodes";
import { SOURCE_LANGUAGE } from "@internal/docs-content/paths";

import type { SiteLanguage } from "#messages/languages";
import { shipsLanguage } from "#messages/languages";
import { MESSAGES } from "#node/messages";
import { readPackageMetadata } from "#node/package-metadata";
import { readShippedLanguages } from "#node/shipped-languages";
import { MARK_COLOR_LIST, MARK_COLORS, readThemeTokens, TYPE_WEIGHTS } from "#site/brand";
import type { BrandPicture } from "#site/brand-pictures";
import { BRAND_PICTURES, brandFileName, SMALL_MARK_FILES } from "#site/brand-pictures";
import { githubBlobUrl, packageGithubUrl } from "#site/github";
import type { PackageFacts } from "#site/package-facts";
import {
  baselineFloors,
  blockGroups,
  factsOf,
  latestRelease,
  newestFirst,
  PACKAGE_SITES,
  releaseIntro,
  RELEASES_ID,
  requirementParts,
  setupSteps,
} from "#site/package-facts";
import type { PackageId } from "#site/package-ids";
import { PACKAGE_IDS } from "#site/package-ids";
import type { SiteId } from "#site/site-origin";
import { pageAddress, productionOrigin } from "#site/site-origin";

/** Where the facts are read, and for which pages. */
interface DataTagsOptions {
  readonly language: SiteLanguage;
  /** Absolute path of the repository root, which holds `packages/`. */
  readonly repoRoot: string;
}

/** The address of a page that every package's site has; the package's folder on GitHub until the site is live. */
function packageAddress(id: PackageId, page: string, { language, repoRoot }: DataTagsOptions): string {
  const shipped = shipsLanguage(readShippedLanguages(repoRoot), id, language);

  return PACKAGE_SITES[id].live
    ? pageAddress(productionOrigin(id), page, shipped ? language : SOURCE_LANGUAGE)
    : packageGithubUrl(id);
}

/** Every package's facts, from its files as they are now. */
function readPackageFacts(repoRoot: string): Array<PackageFacts> {
  const metadata = readPackageMetadata(repoRoot, PACKAGE_IDS);

  return PACKAGE_IDS.map((id) => factsOf(id, metadata[id]));
}

/** The tokens of the theme that the sites load. */
function readTheme(repoRoot: string): ReturnType<typeof readThemeTokens> {
  return readThemeTokens(readFileSync(path.join(repoRoot, "packages/ui/src/css/themes/sky.css"), "utf8"));
}

/**
 * The packages as the hub's `llms.txt` lists them, each with the address of its own.
 *
 * @since 0.0.4
 */
export function packageLinks(options: DataTagsOptions): Array<LlmsTxtPackage> {
  return readPackageFacts(options.repoRoot).map(({ description, id }) => ({
    description,
    name: `@codefast/${id}`,
    url: packageAddress(id, "/llms.txt", options),
  }));
}

/**
 * What each tag that draws facts says on the pages of a site in one language.
 *
 * @remarks
 * A caption that only says which file a fact is from is left out. The theme that `Setup` names is the package's default
 * one, which the page shows before a pick.
 *
 * @since 0.0.4
 */
export function dataTags(site: SiteId, options: DataTagsOptions): DataTags {
  const messages = MESSAGES[options.language];
  const { brand, day, packages: words, releases, specimen } = messages;
  const facts = (): Array<PackageFacts> => readPackageFacts(options.repoRoot);
  const ownFacts = (): PackageFacts | undefined => facts().find(({ id }) => id === site);

  return {
    Baseline: () => [
      bulletList(
        baselineFloors(facts(), messages).map(({ label, note, value }) => [
          strong(label),
          text(` — ${value}. ${note}`),
        ]),
      ),
    ],
    BuildingBlocks: (picks) => {
      const own = ownFacts();

      return own === undefined
        ? []
        : [
            bulletList(
              blockGroups(own, picks, messages).map((group) => [
                strong(group.title),
                text(" — "),
                ...textWithCode(group.text),
              ]),
            ),
          ];
    },
    LatestRelease: () => {
      const latest = latestRelease(facts());

      return latest === undefined
        ? []
        : [paragraph([link(`#${RELEASES_ID}`, [text(releases.latest(day(latest.day)))])])];
    },
    MarkColors: () => [
      bulletList(
        MARK_COLOR_LIST.map((id) => [
          strong(MARK_COLORS[id].name),
          text(` — ${brand.roles[id]} · `),
          inlineCodeOf(MARK_COLORS[id].hex),
        ]),
      ),
    ],
    MarkSpecimen: ({ variant = "mark" }) => {
      const pictures: ReadonlyArray<Pick<BrandPicture, "files" | "id">> =
        variant === "space"
          ? [
              { files: [], id: "space" },
              { files: SMALL_MARK_FILES, id: "size" },
            ]
          : BRAND_PICTURES[variant];

      return [
        bulletList(
          pictures.map(({ files, id }) => {
            const { name, note } = brand.pictures[id];

            return [
              strong(name),
              ...(note === undefined ? [] : [text(` — ${note}`)]),
              ...files.flatMap((file) => [text(" · "), link(file.path, [text(brandFileName(file, brand.uses))])]),
            ];
          }),
        ),
      ];
    },
    Name: ({ avoid, use, write }) => [
      { children: textWithCode(write), type: "strong" },
      text(` — ${use} · ${brand.names.avoid}: ${avoid}`),
    ],
    PackageGrid: () => [
      bulletList(
        facts().map(({ description, group, id, install, version }) => [
          link(packageAddress(id, "/", options), [text(`@codefast/${id}`)]),
          text(` — ${description} · ${words.groups[group]} · ${version} · `),
          inlineCodeOf(install),
        ]),
      ),
    ],
    ReleaseList: () => {
      const packages = facts();

      return [
        paragraph([text(releaseIntro(packages, messages))]),
        bulletList(
          newestFirst(packages).map(({ id, release: { breaking, date }, version }) => [
            link(githubBlobUrl("main", `packages/${id}/CHANGELOG.md`), [text(`${id} ${version}`)]),
            text(` — ${date === undefined ? releases.untagged : day(date, true)}`),
            ...(breaking ? [text(` · ${releases.breaking}`)] : []),
          ]),
        ),
      ];
    },
    Requirements: () => {
      const packages = facts();
      const own = packages.find(({ id }) => id === site);

      return [paragraph([text(requirementParts(own, packages, messages).join(" · "))])];
    },
    Setup: () => {
      const own = ownFacts();

      return own === undefined
        ? []
        : setupSteps(own, undefined, messages).flatMap(({ code, label, lang }) => [
            paragraph([text(label)]),
            codeBlock(lang, code),
          ]);
    },
    Specimen: () => {
      const palettes = ownFacts()?.palettes ?? [];

      return palettes.length === 0
        ? []
        : [paragraph([text(`${specimen.palette}: ${palettes.map(({ id }) => id).join(", ")}`)])];
    },
    ThemeToken: ({ name, role }) => {
      const { dark, light } = readTheme(options.repoRoot)(name);

      return [
        inlineCodeOf(`--${name}`),
        text(` — ${role}`),
        ...(light === undefined ? [] : [text(` · ${brand.light} `), inlineCodeOf(light)]),
        ...(dark === undefined ? [] : [text(` · ${brand.dark} `), inlineCodeOf(dark)]),
      ];
    },
    TypeSpecimen: ({ family }) => [
      paragraph([
        strong(family),
        text(` — ${TYPE_WEIGHTS.map(({ name, weight }) => `${name} ${String(weight)}`).join(", ")}`),
      ]),
    ],
  };
}
