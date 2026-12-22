import {
  ConsentBanner,
  ConsentBannerAccept,
  ConsentBannerActions,
  ConsentBannerDescription,
  ConsentBannerReject,
  ConsentBannerTitle,
} from "@codefast/tracking/react/consent-banner";

import { useAppConsent } from "./use-app-consent";

export function ConsentPrompt() {
  const { consent, isResolved } = useAppConsent();

  // Wait for the region, so an opt-in banner never flashes at an opt-out visitor.
  if (!isResolved) {
    return null;
  }

  return (
    <ConsentBanner consent={consent}>
      <ConsentBannerTitle>Analytics</ConsentBannerTitle>
      <ConsentBannerDescription>
        We count visits to improve this site. <a href="/privacy">Privacy policy</a>
      </ConsentBannerDescription>
      <ConsentBannerActions>
        <ConsentBannerReject>Decline</ConsentBannerReject>
        <ConsentBannerAccept>Accept</ConsentBannerAccept>
      </ConsentBannerActions>
    </ConsentBanner>
  );
}
