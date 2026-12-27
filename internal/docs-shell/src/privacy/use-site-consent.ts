import type { ConsentMode } from "@codefast/tracking";
import { hasGlobalPrivacyControlSignal } from "@codefast/tracking/client/gpc";
import type { UseConsentResult } from "@codefast/tracking/react/use-consent";
import { useConsent } from "@codefast/tracking/react/use-consent";
import { useInitialConsent } from "@codefast/tracking/react/use-initial-consent";

import { useSite } from "#site/site-context";

/**
 * What {@link useSiteConsent} returns.
 *
 * @since 0.0.1
 */
export interface SiteConsent {
  readonly consent: UseConsentResult;
  /** False until the visitor's region default resolves; region-dependent UI waits for it. */
  readonly isResolved: boolean;
  readonly mode: ConsentMode;
}

/**
 * The visitor's consent on this site: the shared cookie's decision over the region default.
 *
 * @since 0.0.1
 */
export function useSiteConsent(): SiteConsent {
  const { consent: runtime } = useSite();
  const { initialConsent, isResolved } = useInitialConsent(runtime.initialConsentStore);
  const consent = useConsent({
    config: runtime.config,
    hasGlobalPrivacyControlSignal: hasGlobalPrivacyControlSignal(),
    mode: initialConsent.mode,
    storage: runtime.storage,
  });

  return { consent, isResolved, mode: initialConsent.mode };
}
