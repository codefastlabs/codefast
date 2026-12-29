/** What the router of every docs site is made with, in the language of the address the page was asked for. */

import type { ModuleLoader, TranslationModule } from "@internal/docs-content/manifest";
import { languagePath, SOURCE_LANGUAGE, splitAddress } from "@internal/docs-content/paths";
import type { ErrorComponentProps, LocationRewrite } from "@tanstack/react-router";
import type { JSX, ReactNode } from "react";
import { translations } from "virtual:docs-content/translations";

import { DocsContext } from "#data/docs-context";
import type { LanguageDocs } from "#data/page-loader";
import { ENGLISH_DOCS, translatedDocs } from "#data/page-loader";
import type { SplitModule } from "#lib/module-cache";
import { moduleCache } from "#lib/module-cache";
import { patiently } from "#lib/patiently";
import { MessagesContext } from "#messages/context";
import { en } from "#messages/en";
import type { TranslationLanguage } from "#messages/languages";
import { TRANSLATION_LANGUAGES } from "#messages/languages";
import type { Messages } from "#messages/table";
import { ErrorPage } from "#pages/error-page";
import { requestAddress } from "#routes/request-address";

/**
 * What the loaders and heads of a site's routes read of its router: the pages and the shell's words, in one language.
 *
 * @since 0.0.4
 */
export interface DocsRouterContext {
  readonly docs: LanguageDocs;
  readonly messages: Messages;
}

/**
 * The options a docs site makes its router with, beside its route tree.
 *
 * @since 0.0.4
 */
export interface DocsRouterOptions {
  readonly context: DocsRouterContext;
  readonly defaultErrorComponent: (props: ErrorComponentProps) => JSX.Element;
  readonly defaultGcTime: 0;
  readonly defaultPreload: "intent";
  readonly rewrite?: LocationRewrite;
  readonly scrollRestoration: true;
  readonly Wrap?: (props: { readonly children: ReactNode }) => JSX.Element;
}

/** The options every page has alike. */
const OPTIONS = {
  defaultErrorComponent: ErrorPage,
  // The router keeps no page left behind, so opening one again waits for its loader. Shown from what the router kept, a
  // page whose script has not come would be blank until the loader has asked for it again.
  defaultGcTime: 0,
  defaultPreload: "intent",
  scrollRestoration: true,
} as const;

/** The shell's words in each language beyond English. */
const TABLES: Readonly<Record<TranslationLanguage, () => Promise<Messages>>> = {
  vi: async () => (await import("#messages/vi")).vi,
};

/** The languages the site ships beyond English. */
const LANGUAGES = TRANSLATION_LANGUAGES.filter((language) => Object.hasOwn(translations, language));

async function loadContext(
  language: TranslationLanguage,
  loadPages: ModuleLoader<TranslationModule>,
): Promise<DocsRouterContext> {
  const [messages, pages] = await Promise.all([TABLES[language](), loadPages()]);

  return { docs: translatedDocs(pages), messages };
}

/** The pages and the words of each language, loaded once however many requests ask for them. */
const contextIn: (language: string) => SplitModule<DocsRouterContext> = moduleCache(
  Object.fromEntries(
    TRANSLATION_LANGUAGES.map((language) => {
      const loadPages = translations[language];

      return [language, loadPages && (() => loadContext(language, loadPages))];
    }),
  ),
  "language",
);

/**
 * Waits for the scripts the server named for the page, which the router needs to draw it.
 *
 * @remarks
 * A router that takes the page over without one of them throws, and React takes away all that the server drew. Until
 * they have come, the page stays as it is: its text is there, and its links open documents.
 */
async function pageScripts(): Promise<void> {
  if (typeof document === "undefined") {
    return;
  }

  const links = document.querySelectorAll<HTMLLinkElement>('link[rel="modulepreload"]');

  await Promise.all(Array.from(links, ({ href }) => patiently(() => import(/* @vite-ignore */ href))));
}

/**
 * Makes the options of a site's router for the page that was asked for, once the page's scripts have come.
 *
 * @remarks
 * The address alone decides the language. The router's own paths are the English ones: it takes the language off the
 * address it reads and puts it on every address it writes, so a route or a link never names one. An English page takes
 * none of this, and its links are written as they are.
 *
 * @since 0.0.4
 */
export async function docsRouterOptions(): Promise<DocsRouterOptions> {
  const { language } = splitAddress(new URL(requestAddress()).pathname, LANGUAGES);
  const scripts = pageScripts();

  if (language === SOURCE_LANGUAGE) {
    await scripts;

    return { ...OPTIONS, context: { docs: ENGLISH_DOCS, messages: en } };
  }

  const [context] = await Promise.all([patiently(contextIn(language).load), scripts]);

  return {
    ...OPTIONS,
    context,
    rewrite: {
      input: ({ url }) => {
        url.pathname = splitAddress(url.pathname, LANGUAGES).path;

        return url;
      },
      output: ({ url }) => {
        url.pathname = languagePath(language, url.pathname);

        return url;
      },
    },
    Wrap: ({ children }) => (
      <MessagesContext value={context.messages}>
        <DocsContext value={context.docs}>{children}</DocsContext>
      </MessagesContext>
    ),
  };
}
