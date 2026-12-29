import type { StoredItem } from "@internal/docs-content/vocabulary";

import type { Messages } from "#messages/table";
import {
  APPEARANCE_MAX_AGE_DAYS,
  APPEARANCE_STORAGE,
  CONSENT_MAX_AGE_DAYS,
  CONSENT_STORAGE_OPTIONS,
  INITIAL_CONSENT_SESSION_KEY,
  PACKAGE_MANAGER_STORAGE_KEY,
  PREFERENCE_REISSUE_SESSION_KEY,
} from "#privacy/preferences";

/**
 * One cookie or key the sites set: its name, where it is kept, and which of the table's words say how long and what for.
 *
 * @since 0.0.4
 */
export interface StoredEntry {
  readonly lasts: (lasts: Messages["storedItems"]["lasts"]) => string;
  readonly name: string;
  readonly purpose: keyof Messages["storedItems"]["purposes"];
  readonly where: keyof Messages["storedItems"]["places"];
}

function appearanceCookieName(): string {
  if (APPEARANCE_STORAGE.type !== "cookie") {
    throw new Error("The privacy page lists the appearance preference as a cookie, but it is kept in local storage.");
  }

  return APPEARANCE_STORAGE.name;
}

/** Where the router keeps how far each page was scrolled. It exports no name for it, so a unit test compares the two. */
const SCROLL_SESSION_KEY = "tsr-scroll-restoration-v1_3";

/**
 * Every cookie and storage key the codefastlabs.com sites set for themselves, named by the code that sets it.
 *
 * @since 0.0.1
 */
export const STORED_ITEMS: ReadonlyArray<StoredEntry> = [
  {
    lasts: (lasts) => lasts.fromChoice(CONSENT_MAX_AGE_DAYS),
    name: CONSENT_STORAGE_OPTIONS.cookieName,
    purpose: "consent",
    where: "cookie",
  },
  {
    lasts: (lasts) => lasts.appearance(APPEARANCE_MAX_AGE_DAYS),
    name: appearanceCookieName(),
    purpose: "appearance",
    where: "cookie",
  },
  {
    lasts: (lasts) => lasts.untilClosed,
    name: INITIAL_CONSENT_SESSION_KEY,
    purpose: "region",
    where: "session",
  },
  {
    lasts: (lasts) => lasts.untilClosed,
    name: PREFERENCE_REISSUE_SESSION_KEY,
    purpose: "reissue",
    where: "session",
  },
  {
    lasts: (lasts) => lasts.untilClosed,
    name: SCROLL_SESSION_KEY,
    purpose: "scroll",
    where: "session",
  },
  {
    lasts: (lasts) => lasts.untilCleared,
    name: PACKAGE_MANAGER_STORAGE_KEY,
    purpose: "packageManager",
    where: "local",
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
export const EXAMPLE_ITEMS: ReadonlyArray<StoredEntry> = [
  {
    lasts: (lasts) => lasts.days(7),
    name: "sidebar_state",
    purpose: "sidebar",
    where: "cookie",
  },
  {
    lasts: (lasts) => lasts.untilCleared,
    name: "mail-panel-sizes",
    purpose: "panels",
    where: "local",
  },
];

/**
 * Every row of the privacy page's table and of its Markdown: what the sites store, then what their examples do.
 *
 * @since 0.0.3
 */
export function listedItems({ storedItems }: Messages): Array<StoredItem> {
  return [...STORED_ITEMS, ...EXAMPLE_ITEMS].map((item) => ({
    lasts: item.lasts(storedItems.lasts),
    name: item.name,
    purpose: storedItems.purposes[item.purpose],
    where: storedItems.places[item.where],
  }));
}
