import { ConsentToggle } from "@codefast/tracking/react/consent-banner";

import { useAppConsent } from "./use-app-consent";

export function PrivacyChoices() {
  const { consent } = useAppConsent();

  return (
    <ConsentToggle
      allowLabel="Allow analytics"
      consent={consent}
      denyLabel="Turn analytics off"
      toggledCategories={["analytics"]}
    />
  );
}
