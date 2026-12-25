import {
  APPEARANCE_MAX_AGE_DAYS,
  APPEARANCE_STORAGE,
  CONSENT_MAX_AGE_DAYS,
  CONSENT_STORAGE_OPTIONS,
  INITIAL_CONSENT_SESSION_KEY,
  PACKAGE_MANAGER_STORAGE_KEY,
  PREFERENCE_REISSUE_SESSION_KEY,
} from "#preferences";

/**
 * The regions whose law asks for consent first, as the privacy page names them.
 *
 * @remarks
 * `@codefast/tracking` decides them by country code in a server-only module, so this restates that list, and a unit
 * test holds it, the page's Markdown and the code equal.
 *
 * @since 0.0.1
 */
export const OPT_IN_REGIONS = "the EU, the UK, Iceland, Liechtenstein, Norway and Vietnam";

/**
 * One thing the sites keep in a visitor's browser, as the privacy page lists it.
 *
 * @since 0.0.1
 */
export interface StoredItem {
  readonly lasts: string;
  readonly name: string;
  readonly purpose: string;
  readonly where: "Cookie" | "Local storage" | "Session storage";
}

function appearanceCookieName(): string {
  if (APPEARANCE_STORAGE.type !== "cookie") {
    throw new Error("The privacy page lists the appearance preference as a cookie, but it is kept in local storage.");
  }

  return APPEARANCE_STORAGE.name;
}

/**
 * Every cookie and storage key the codefastlabs.com sites set for themselves, named by the code that sets it.
 *
 * @since 0.0.1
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
    name: PREFERENCE_REISSUE_SESSION_KEY,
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

/**
 * What an example on a site stores once a visitor uses it: a cookie its component writes, or a key of the example's own.
 *
 * @remarks
 * An example cannot be imported here, so a unit test finds each one that stores something and checks that it is listed.
 *
 * @since 0.0.1
 */
export const EXAMPLE_ITEMS: ReadonlyArray<StoredItem> = [
  {
    lasts: "7 days",
    name: "sidebar_state",
    purpose: "Whether you left a ui example's sidebar open",
    where: "Cookie",
  },
  {
    lasts: "Until you clear it",
    name: "mail-panel-sizes",
    purpose: "The panel sizes you set in a ui example",
    where: "Local storage",
  },
];
