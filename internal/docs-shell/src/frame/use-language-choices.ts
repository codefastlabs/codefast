import { languagePath, SOURCE_LANGUAGE } from "@internal/docs-content/paths";
import { useLocation } from "@tanstack/react-router";
import { languages } from "virtual:docs-shell/languages";

import { useDocs } from "#data/docs-context";
import { useMessages } from "#messages/context";
import type { SiteLanguage } from "#messages/languages";
import { LANGUAGES } from "#messages/languages";
import { useSite } from "#site/site-context";

/**
 * A language of the site, as the reader of a page picks it.
 *
 * @since 0.0.4
 */
export interface LanguageChoice {
  /** Whether the page is open in it. */
  readonly current: boolean;
  /** The open page in this language, at the same section. */
  readonly href: string;
  readonly language: SiteLanguage;
  readonly name: string;
  /** Whether the page waits for its translation, and shows its English text there under a note. */
  readonly untranslated: boolean;
}

/**
 * The languages of the site with the open page's address in each, English first; none on a site in English alone, which
 * has nothing to pick.
 *
 * @remarks
 * A page built from the package's data, such as the API reference, is English in every language by design, so it never
 * counts as untranslated.
 *
 * @since 0.0.4
 */
export function useLanguageChoices(): ReadonlyArray<LanguageChoice> {
  const { config } = useSite();
  const { language: open } = useMessages();
  const { manifest } = useDocs();
  const { href, pathname } = useLocation();
  const shipped = languages[config.id] ?? [];

  if (shipped.length === 0) {
    return [];
  }

  const choices: ReadonlyArray<SiteLanguage> = [SOURCE_LANGUAGE, ...shipped];
  const page = manifest.pages.find((candidate) => candidate.url === pathname);
  const written: ReadonlyArray<string> = [SOURCE_LANGUAGE, ...(page?.translations ?? [])];

  return choices.map((language) => ({
    current: language === open,
    href: languagePath(language, href),
    language,
    name: LANGUAGES[language].name,
    untranslated: page !== undefined && !written.includes(language),
  }));
}
