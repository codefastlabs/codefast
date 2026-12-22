import { hasGlobalPrivacyControlSignal } from "@codefast/tracking/client/gpc";
import { useConsent } from "@codefast/tracking/react/use-consent";
import { useInitialConsent } from "@codefast/tracking/react/use-initial-consent";

import { consentConfig, consentRuntime } from "./consent";
import { forgetVisitor } from "./withdrawal";

export function useAppConsent() {
  // The strictest default until the server function answers.
  const { initialConsent, isResolved } = useInitialConsent(consentRuntime.initialConsentStore);
  const consent = useConsent({
    config: consentConfig,
    hasGlobalPrivacyControlSignal: hasGlobalPrivacyControlSignal(),
    mode: initialConsent.mode,
    onDecision: forgetVisitor,
    storage: consentRuntime.storage,
  });

  return { consent, isResolved };
}
