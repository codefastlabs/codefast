import {
  ConsentBanner as ConsentBannerRoot,
  ConsentBannerAccept,
  ConsentBannerActions,
  ConsentBannerDescription,
  ConsentBannerReject,
} from "@codefast/tracking/react/consent-banner";
import { cn } from "@codefast/ui/lib/utils";
import { buttonVariants } from "@codefast/ui/variants/button";
import type { JSX } from "react";
import { useEffect, useRef, useState } from "react";

import { setPrivacyChoicesOpen, usePrivacyChoicesOpen } from "#privacy-choices-store";
import { siteOrigin } from "#site-config";
import { useSiteConsent } from "#use-site-consent";

/**
 * What the banner asks, before its link to the privacy policy.
 *
 * @since 0.0.1
 */
export const CONSENT_QUESTION =
  "We count page views with Google Analytics and Vercel Web Analytics. Whether counting waits for your choice depends on your region. Your choice applies to every codefastlabs.com site.";

const STATUS_CLEAR_MS = 5000;

/**
 * The card the banner and its after-choice status line share: bottom inline-end, 400px wide from 768px, full width
 * 16px from the edges below.
 */
const CARD_CLASS =
  "fixed inset-x-4 bottom-4 z-50 rounded-xl bg-popover p-4 text-sm leading-5 text-popover-foreground shadow-lg ring-1 ring-foreground/10 md:inset-x-auto md:inset-e-6 md:bottom-6 md:w-[400px]";

const ACTION_CLASS = cn(buttonVariants({ variant: "outline" }), "hit-area min-w-24 max-md:flex-1");

/**
 * The consent banner: non-modal, bottom inline-end, with Decline and Accept given equal weight.
 *
 * @remarks
 * It asks every visitor who has not decided, in both region modes: the copy says counting may already run, and the
 * decision is shared by every codefastlabs.com site, so asking once is worth more than staying quiet in opt-out regions.
 * Privacy choices in the footer or menu reopen it, focused, with Close and Escape keeping the current choice. After a
 * choice, a status line in the same place says what was saved and where to change it, then clears.
 *
 * @since 0.0.1
 */
export function ConsentBanner(): JSX.Element | null {
  const { consent, isResolved } = useSiteConsent();
  const reopened = usePrivacyChoicesOpen();
  const [saved, setSaved] = useState<"accepted" | "declined" | undefined>(undefined);
  const bannerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (saved === undefined) {
      return;
    }

    const timer = setTimeout(() => {
      setSaved(undefined);
    }, STATUS_CLEAR_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [saved]);

  const decided = (accepted: boolean): void => {
    setPrivacyChoicesOpen(false);
    setSaved(accepted ? "accepted" : "declined");
  };

  // The store publishes only after hydration, so nothing region-dependent renders on the server or the first paint.
  const open = isResolved && (reopened || consent.decision === undefined);

  // Reopened on request, the banner takes focus and gives it back to the control that opened it when it closes.
  useEffect(() => {
    if (!open || !reopened) {
      return;
    }

    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    bannerRef.current?.focus();

    return () => {
      if (opener?.isConnected === true) {
        opener.focus();
      }
    };
  }, [open, reopened]);

  return (
    <>
      {/* One persistent live region, empty while asking, so the line written into it after a choice is announced. */}
      <output aria-atomic="true" aria-live="polite" className="block">
        {saved === undefined || open ? null : (
          <span className={`block ${CARD_CLASS}`}>
            <span>
              {saved === "accepted"
                ? "Page views are counted on every codefastlabs.com site."
                : "Page views are not counted on any codefastlabs.com site."}{" "}
              Change it any time from <span className="font-medium">Privacy choices</span> in the footer.
            </span>
          </span>
        )}
      </output>
      {open ? (
        <ConsentBannerRoot
          aria-label="Privacy choices"
          className={cn(CARD_CLASS, "flex flex-wrap items-center gap-x-4 gap-y-3 max-md:flex-col max-md:items-stretch")}
          consent={consent}
          open
          ref={bannerRef}
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key === "Escape" && reopened) {
              setPrivacyChoicesOpen(false);
            }
          }}
        >
          <ConsentBannerDescription className="flex-[1_1_280px] max-md:flex-none">
            {CONSENT_QUESTION}{" "}
            <a
              className="font-medium text-primary underline underline-offset-4 hover:text-foreground"
              href={`${siteOrigin("hub")}/privacy`}
            >
              Privacy policy
            </a>
          </ConsentBannerDescription>
          <ConsentBannerActions className="flex flex-none gap-2">
            {reopened && consent.decision !== undefined ? (
              <button
                className={cn(buttonVariants({ variant: "ghost" }), "hit-area me-auto")}
                type="button"
                onClick={() => {
                  setPrivacyChoicesOpen(false);
                }}
              >
                Close
              </button>
            ) : null}
            <ConsentBannerReject
              className={ACTION_CLASS}
              onClick={() => {
                decided(false);
              }}
            >
              Decline
            </ConsentBannerReject>
            <ConsentBannerAccept
              className={ACTION_CLASS}
              onClick={() => {
                decided(true);
              }}
            >
              Accept
            </ConsentBannerAccept>
          </ConsentBannerActions>
        </ConsentBannerRoot>
      ) : null}
    </>
  );
}
