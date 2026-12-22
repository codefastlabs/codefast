import { ConsentToggle } from "@codefast/tracking/react/consent-banner";

import { useAppConsent } from "./use-app-consent";

export function AdsChoice() {
  const { consent } = useAppConsent();

  // Flips `ads` alone, and reads "Do Not Sell or Share My Personal Information" while ads is granted.
  return <ConsentToggle allowLabel="Allow personalized ads" consent={consent} />;
}
