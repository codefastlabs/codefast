import { Button } from "@codefast/ui/button";
import type { ErrorComponentProps } from "@tanstack/react-router";
import type { JSX } from "react";
import { useEffect } from "react";

import { PageMain } from "#frame/page-main";
import { ModuleLoadError } from "#lib/module-cache";
import { useMessages } from "#messages/context";
import { MessagePage, StartButton } from "#pages/message-page";

function reloadPage(): void {
  window.location.reload();
}

/**
 * What stands in the site's frame for a page the router could not open.
 *
 * @remarks
 * A page whose script did not come opens as a document instead: the server drew it whole, so it needs no script. A
 * visitor who is offline would only get the browser's own error that way, so they get the message, as they do for any
 * other error.
 *
 * @since 0.0.4
 */
export function ErrorPage({ error }: ErrorComponentProps): JSX.Element {
  const { pageError } = useMessages();
  const opensDocument = error instanceof ModuleLoadError && navigator.onLine;

  if (typeof window === "undefined") {
    // A build stops at the page that answers with this one, and nothing else in its log says why.
    console.error(error);
  }

  useEffect(() => {
    if (opensDocument) {
      reloadPage();
    }
  }, [opensDocument]);

  if (opensDocument) {
    return <PageMain>{null}</PageMain>;
  }

  return (
    <MessagePage
      actions={
        <>
          <Button className="hit-area" onClick={reloadPage}>
            {pageError.reload}
          </Button>
          <StartButton variant="outline" />
        </>
      }
      lead={pageError.lead}
      title={pageError.title}
    />
  );
}
