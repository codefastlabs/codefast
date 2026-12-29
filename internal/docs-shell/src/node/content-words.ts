import type { DocsWords } from "@internal/docs-content/words";

import type { SiteLanguage } from "#messages/languages";
import { BUILD_MESSAGES, MESSAGES } from "#node/messages";

/** Words that open a label, as they stand inside brackets. */
function uncapitalized(words: string): string {
  return `${words.charAt(0).toLowerCase()}${words.slice(1)}`;
}

/**
 * What docs-content says in a language, in the words the page has for the same things, so a page and its Markdown
 * agree.
 *
 * @since 0.0.4
 */
export function contentWords(language: SiteLanguage): DocsWords {
  const { anatomy, chain, consent, countWord, packages, props, reference, storedItems } = MESSAGES[language];
  const { categories, key, pages, privacyChoices } = BUILD_MESSAGES[language];
  const [before, page, between, after] = privacyChoices;

  return {
    countWord,
    key,
    markdown: {
      api: reference.api,
      categories,
      chain: { fault: uncapitalized(chain.fault), picked: uncapitalized(chain.picked) },
      packages: packages.title,
      pages,
      parts: { renders: `${anatomy.renders}: `, write: `${anatomy.write}: ` },
      privacyChoices: [before, page, between, consent.title, after],
      props,
      storedItems: storedItems.heads,
    },
  };
}
