import type { JSX } from "react";

import { SITES, siteHref } from "#site-config";

/**
 * Every package site as a card, for the hub's home.
 */
export function PackageGrid(): JSX.Element {
  return (
    <section aria-labelledby="packages" className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold tracking-tight" id="packages">
        Packages
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {SITES.filter((site) => site.packageName !== undefined).map((site) => (
          <li key={site.id} className="flex">
            <a
              className="flex w-full flex-col gap-1.5 rounded-xl border border-border p-5 transition-colors hover:bg-muted"
              href={siteHref(site.id)}
            >
              <span className="font-mono text-sm font-medium">{site.packageName}</span>
              <span className="text-sm leading-6 text-muted-foreground">{site.description}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
