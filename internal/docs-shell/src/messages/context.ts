import type { Context } from "react";
import { createContext, use } from "react";

import { en } from "#messages/en";
import { englishLang } from "#messages/languages";
import type { Messages } from "#messages/table";

/**
 * The words the shell around it says; English where nothing sets another table.
 *
 * @remarks
 * Hand it a table itself, never a copy: a new value makes React drop the server HTML of every `<Hydrate>` still waiting.
 *
 * @since 0.0.4
 */
export const MessagesContext: Context<Messages> = createContext<Messages>(en);

/**
 * Reads the shell's words in the language of the page.
 *
 * @since 0.0.4
 */
export function useMessages(): Messages {
  return use(MessagesContext);
}

/**
 * The tag that marks English text on the page, such as a package's description; nothing on an English page.
 *
 * @since 0.0.4
 */
export function useEnglishLang(): "en" | undefined {
  return englishLang(useMessages().language);
}
