import { Alert, AlertDescription, AlertTitle } from "@codefast/ui/alert";
import { SOURCE_LANGUAGE } from "@internal/docs-content/paths";
import { useLocation } from "@tanstack/react-router";
import { LanguagesIcon } from "lucide-react";
import type { JSX } from "react";

import { useMessages } from "#messages/context";

/**
 * Says that the page has no translation yet, and links the English one.
 *
 * @remarks
 * A plain link to the router's own path, which is the English address: a router link would put the reader's language
 * back on it.
 *
 * @since 0.0.4
 */
export function UntranslatedNote(): JSX.Element {
  const { page } = useMessages();
  const { pathname } = useLocation();

  return (
    <Alert role="note">
      <LanguagesIcon aria-hidden />
      <AlertTitle>{page.untranslated.title}</AlertTitle>
      <AlertDescription>
        {page.untranslated.text}{" "}
        <a href={pathname} hrefLang={SOURCE_LANGUAGE}>
          {page.untranslated.link}
        </a>
      </AlertDescription>
    </Alert>
  );
}
