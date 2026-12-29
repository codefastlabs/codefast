import { useGoogleConsentSync } from "@codefast/tracking";

import { useAppConsent } from "./use-app-consent";

export function GoogleConsent() {
  const { consent } = useAppConsent();

  useGoogleConsentSync(consent);

  return null;
}
