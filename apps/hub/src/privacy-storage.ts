import {
  APPEARANCE_MAX_AGE_DAYS,
  APPEARANCE_STORAGE,
  CONSENT_MAX_AGE_DAYS,
  CONSENT_STORAGE_OPTIONS,
  INITIAL_CONSENT_SESSION_KEY,
} from "@internal/docs-shell/preferences";

/**
 * One thing the sites keep in a visitor's browser, as the privacy page lists it.
 */
export interface StoredItem {
  readonly lasts: string;
  readonly name: string;
  readonly purpose: string;
  readonly where: "Cookie" | "Local storage" | "Session storage";
}

// TODO(#1383): import these two from docs-shell once it exports them; until then they mirror
// `use-preference-reissue.ts` and `tags/install-command.tsx`.
const PREFERENCES_REISSUED_SESSION_KEY = "codefast-preferences-reissued";
const PACKAGE_MANAGER_STORAGE_KEY = "codefast-package-manager";

function appearanceCookieName(): string {
  if (APPEARANCE_STORAGE.type !== "cookie") {
    throw new Error("The privacy page lists the appearance preference as a cookie, but it is kept in local storage.");
  }

  return APPEARANCE_STORAGE.name;
}

/**
 * Every cookie and storage key the codefastlabs.com sites set, named by the code that sets it.
 */
export const STORED_ITEMS: ReadonlyArray<StoredItem> = [
  {
    lasts: `${CONSENT_MAX_AGE_DAYS} days from your choice`,
    name: CONSENT_STORAGE_OPTIONS.cookieName,
    purpose: "Whether you allowed analytics, shared by every site",
    where: "Cookie",
  },
  {
    lasts: `${APPEARANCE_MAX_AGE_DAYS} days; removed for Automatic`,
    name: appearanceCookieName(),
    purpose: "Your light or dark choice, shared by every site",
    where: "Cookie",
  },
  {
    lasts: "Until the tab closes",
    name: INITIAL_CONSENT_SESSION_KEY,
    purpose: "Your region's default, looked up once a session",
    where: "Session storage",
  },
  {
    lasts: "Until the tab closes",
    name: PREFERENCES_REISSUED_SESSION_KEY,
    purpose: "Marks that the cookies were refreshed this session",
    where: "Session storage",
  },
  {
    lasts: "Until you clear it",
    name: PACKAGE_MANAGER_STORAGE_KEY,
    purpose: "The package manager the install tabs show",
    where: "Local storage",
  },
];
