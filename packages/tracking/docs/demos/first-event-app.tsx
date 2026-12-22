import { useConsent, useInitialConsent } from "@codefast/tracking";

import { consentConfig, consentRuntime } from "./basic-consent";
import { tracker } from "./console-tracker";

export function App() {
  const { initialConsent } = useInitialConsent(consentRuntime.initialConsentStore);
  const consent = useConsent({
    config: consentConfig,
    mode: initialConsent.mode,
    storage: consentRuntime.storage,
  });

  return (
    <main>
      <button onClick={() => tracker.track("copy_code", { name: "button" })}>Copy</button>
      <button onClick={consent.grantAll}>Accept analytics</button>
      <button onClick={consent.denyAll}>Decline analytics</button>
      <p>Analytics: {consent.isAnalyticsAllowed ? "allowed" : "denied"}</p>
    </main>
  );
}
