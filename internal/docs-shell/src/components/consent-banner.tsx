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

const STATUS_CLEAR_MS = 5000;

/**
 * The consent banner: non-modal, bottom inline-end, with Decline and Accept given equal weight.
 *
 * @remarks
 * It asks every visitor who has not decided, in both region modes: the copy says counting may already run, and the
 * decision is shared by every codefastlabs.com site, so asking once is worth more than staying quiet in opt-out regions.
 * Privacy choices in the footer or menu reopen it, focused, with Close and Escape keeping the current choice.
 */
export function ConsentBanner(): JSX.Element | null {
  const { consent, isResolved } = useSiteConsent();
  const reopened = usePrivacyChoicesOpen();
  const [status, setStatus] = useState("");
  const bannerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (status === "") {
      return;
    }

    const timer = setTimeout(() => {
      setStatus("");
    }, STATUS_CLEAR_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [status]);

  const decided = (accepted: boolean): void => {
    setPrivacyChoicesOpen(false);
    setStatus(
      `${accepted ? "Analytics on." : "Analytics off."} Change it any time from Privacy choices in the footer.`,
    );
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
      <output aria-live="polite" className="sr-only">
        {status}
      </output>
      {open ? (
        <ConsentBannerRoot
          aria-label="Privacy choices"
          className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-3 rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-lg sm:inset-x-auto sm:inset-e-4 sm:w-[400px]"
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
          <ConsentBannerDescription className="text-sm leading-6 text-muted-foreground">
            We count page views with privacy-friendly analytics. Whether counting waits for your choice depends on your
            region. Your choice applies to every codefastlabs.com site.{" "}
            <a
              className="font-medium text-foreground underline underline-offset-4"
              href={`${siteOrigin("hub")}/privacy`}
            >
              Privacy policy
            </a>
          </ConsentBannerDescription>
          <ConsentBannerActions className="flex justify-end gap-2">
            {reopened && consent.decision !== undefined ? (
              <button
                className={cn(buttonVariants({ size: "sm", variant: "ghost" }), "me-auto min-h-11 sm:min-h-8")}
                type="button"
                onClick={() => {
                  setPrivacyChoicesOpen(false);
                }}
              >
                Close
              </button>
            ) : null}
            <ConsentBannerReject
              className={cn(buttonVariants({ size: "sm", variant: "outline" }), "min-h-11 sm:min-h-8")}
              onClick={() => {
                decided(false);
              }}
            >
              Decline
            </ConsentBannerReject>
            <ConsentBannerAccept
              className={cn(buttonVariants({ size: "sm", variant: "outline" }), "min-h-11 sm:min-h-8")}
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
