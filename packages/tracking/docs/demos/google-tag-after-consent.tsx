import { loadGtagScript, useGoogleConsentSync } from "@codefast/tracking";

import { useAppConsent } from "./use-app-consent";

function loadGoogleTag(): void {
  loadGtagScript({ gaMeasurementId: "G-XXXXXXX" });
}

export function GoogleTagAfterConsent() {
  const { consent } = useAppConsent();

  useGoogleConsentSync(consent, { loadGtagScript: loadGoogleTag });

  return null;
}
