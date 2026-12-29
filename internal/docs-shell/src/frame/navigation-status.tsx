import { useRouter } from "@tanstack/react-router";
import type { JSX } from "react";
import { useEffect, useState } from "react";

import { useMessages } from "#messages/context";

/** How long a page may take to open before the shell shows that it loads. */
const PATIENCE_MS = 300;

/**
 * How long after a page has opened its title is said. The menu or the search that led there has closed by then and given
 * the focus back, and a screen reader breaks off what it says when the focus moves.
 */
const PAUSE_MS = 400;

/** How long the title stays: it stands after the footer, where nobody should come upon it at the end of the page. */
const STAY_MS = 5000;

interface OpenedPage {
  readonly address: string;
  readonly language: string | undefined;
  readonly title: string;
}

/** What the page calls itself, in the language it is written in; nothing on a page without a title. */
function readPage(address: string): OpenedPage | undefined {
  const heading = document.querySelector("h1");

  return heading === null
    ? undefined
    : { address, language: heading.closest<HTMLElement>("[lang]")?.lang, title: heading.textContent };
}

/**
 * Says the title of a page that opens in place, of which the browser says nothing, and shows and says that a page loads
 * once it takes longer than a moment.
 *
 * @since 0.0.4
 */
export function NavigationStatus(): JSX.Element {
  const router = useRouter();
  const { page: words } = useMessages();
  const [status, setStatus] = useState<OpenedPage | "loading" | undefined>();

  useEffect(() => {
    let phase: "late" | "open" | "opening" = "open";
    let timer: ReturnType<typeof setTimeout> | undefined;
    // The first page came with its document, whose title the browser gives.
    let said = readPage(router.state.location.pathname);

    function wait(ms: number, next: () => void): void {
      clearTimeout(timer);
      timer = setTimeout(next, ms);
    }

    function say(page: OpenedPage): void {
      said = page;
      setStatus(page);
      wait(STAY_MS, () => {
        setStatus(undefined);
      });
    }

    const unsubscribeStart = router.subscribe("onBeforeLoad", () => {
      // Whoever presses a second link has waited since the first.
      if (phase !== "open") {
        return;
      }

      phase = "opening";
      wait(PATIENCE_MS, () => {
        phase = "late";
        setStatus("loading");
      });
    });
    const unsubscribeEnd = router.subscribe("onResolved", ({ toLocation }) => {
      const page = readPage(toLocation.pathname);

      // An empty page is one whose document is on its way.
      if (page === undefined) {
        return;
      }

      // The address alone does not tell: a page that failed to open has the address of the one that opens at last.
      const isNews = phase === "late" || page.address !== said?.address || page.title !== said.title;

      phase = "open";
      clearTimeout(timer);
      setStatus(undefined);

      if (isNews) {
        wait(PAUSE_MS, () => {
          say(page);
        });
      }
    });

    return () => {
      clearTimeout(timer);
      unsubscribeStart();
      unsubscribeEnd();
    };
  }, [router]);

  return (
    <>
      {/* An open dialog hides the page from a screen reader, but for what says that it is live. */}
      <output aria-live="polite" className="sr-only">
        {status === "loading" ? words.loading : <span lang={status?.language}>{status?.title}</span>}
      </output>
      {status === "loading" ? (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-x-0 top-0 z-60 overflow-hidden rtl:-scale-x-100"
          data-slot="page-loading"
        >
          <div className="animate-page-loading border-t-2 border-primary" />
        </div>
      ) : null}
    </>
  );
}
