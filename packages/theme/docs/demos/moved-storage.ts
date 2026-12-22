import type { AppearanceStorage } from "@codefast/theme";
import { STORAGE_KEY } from "@codefast/theme/constants";

export const appearanceStorage: AppearanceStorage = {
  type: "cookie",
  name: "ui-appearance",
  domain: "example.com",
  maxAgeDays: 400,
  // Read once where there is no cookie yet, then removed by the first write.
  legacyLocalStorageKey: STORAGE_KEY,
};
