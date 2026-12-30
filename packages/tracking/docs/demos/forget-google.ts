import { createConsentWithdrawalHandler } from "@codefast/tracking/client/consent-withdrawal";
import { clearGoogleAnalyticsCookies } from "@codefast/tracking/destinations/google-analytics";

export const forgetGoogle = createConsentWithdrawalHandler({ clearGoogleAnalyticsCookies });
