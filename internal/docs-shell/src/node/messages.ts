import { en, enBuild } from "#messages/en";
import type { SiteLanguage } from "#messages/languages";
import type { BuildMessages, Messages } from "#messages/table";
import { vi, viBuild } from "#messages/vi";

/**
 * The shell's words in every language, for the site build.
 *
 * @remarks
 * A component reads `useMessages` instead: a page loads the words of its own language alone.
 *
 * @since 0.0.4
 */
export const MESSAGES: Readonly<Record<SiteLanguage, Messages>> = { en, vi };

/**
 * The words that only the site build says or looks for, in every language.
 *
 * @since 0.0.4
 */
export const BUILD_MESSAGES: Readonly<Record<SiteLanguage, BuildMessages>> = { en: enBuild, vi: viBuild };
