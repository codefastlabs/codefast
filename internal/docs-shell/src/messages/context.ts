import type { Context } from "react";
import { createContext, use } from "react";

import { en } from "#messages/en";
import type { Messages } from "#messages/table";

/**
 * The words the shell around it says; English where nothing sets another table.
 *
 * @remarks
 * Hand it a table itself, never a copy: a new value makes React drop the server HTML of every `<Hydrate>` still waiting.
 */
export const MessagesContext: Context<Messages> = createContext<Messages>(en);

/**
 * Reads the shell's words in the language of the page.
 */
export function useMessages(): Messages {
  return use(MessagesContext);
}
