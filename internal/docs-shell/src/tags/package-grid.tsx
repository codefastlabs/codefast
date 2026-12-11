import { ToggleGroup, ToggleGroupItem } from "@codefast/ui/toggle-group";
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";
import type { JSX } from "react";
import { useState, useSyncExternalStore } from "react";

import type { PackageFacts, PackageGroup } from "#site-config";
import { PACKAGE_GROUPS, allPackageFacts, siteEntry, siteHref } from "#site-config";
import { CopyButton } from "#tags/copy-button";
import type { SectionParts } from "#tags/section";

type Filter = PackageGroup | "All";

const FILTERS: ReadonlyArray<Filter> = ["All", ...PACKAGE_GROUPS];

// The filter sits in the section's header and the cards below it, so both read one store; a page has one grid.
let current: Filter = "All";
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function setFilter(next: Filter): void {
  current = next;

  for (const listener of listeners) {
    listener();
  }
}

function useFilter(): Filter {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => "All",
  );
}

/**
 * The package grid's filter: one toggle per group, a sideways strip on a phone.
 */
function PackageFilter(): JSX.Element {
  const filter = useFilter();

  return (
    <div className="max-w-full min-w-0 overflow-x-auto pb-1 max-md:flex-[1_1_100%] md:overflow-visible md:pb-0">
      <ToggleGroup
        aria-label="Show packages"
        className="flex-nowrap"
        type="single"
        value={filter}
        onValueChange={(value) => {
          const next = FILTERS.find((candidate) => candidate === value);

          if (next !== undefined) {
            setFilter(next);
          }
        }}
      >
        {FILTERS.map((option) => (
          <ToggleGroupItem key={option} className="max-md:min-h-11" value={option}>
            {option}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

function PackageCard({ facts }: { readonly facts: PackageFacts }): JSX.Element {
  const [status, setStatus] = useState("");
  const entry = siteEntry(facts.id);
  const href = siteHref(facts.id);
  const where = entry.live ? new URL(href).host : "Package on GitHub";

  return (
    <article className="relative flex flex-col gap-4 rounded-xl bg-card p-4 text-card-foreground shadow-xs ring-1 ring-foreground/10 has-[.package-link:focus-visible]:outline-2 has-[.package-link:focus-visible]:outline-offset-2 has-[.package-link:focus-visible]:outline-ring has-[a:hover]:shadow-md has-[a:hover]:ring-foreground/20">
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
        <span>{facts.group}</span>
        <span className="font-mono">v{facts.version}</span>
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold">
          <a
            className="package-link outline-none after:absolute after:inset-0 after:rounded-xl after:content-['']"
            href={href}
          >
            <span className="font-medium text-muted-foreground">@codefast/</span>
            {facts.id}
            {entry.live ? null : <span className="sr-only"> (opens another site)</span>}
          </a>
        </h3>
        <p className="text-sm text-muted-foreground">{facts.description}</p>
      </div>
      <div className="relative z-1 flex min-h-8 items-center gap-1 rounded-lg bg-muted py-1 ps-2 pe-0.5 font-mono text-sm leading-6 has-[code:focus-visible]:outline-2 has-[code:focus-visible]:outline-offset-2 has-[code:focus-visible]:outline-ring">
        <span aria-hidden className="text-muted-foreground select-none">
          $
        </span>
        <code
          className="min-w-0 flex-auto [scrollbar-width:none] overflow-x-auto [mask-image:linear-gradient(to_right,#000_calc(100%-12px),transparent)] pe-3 whitespace-nowrap outline-none rtl:[mask-image:linear-gradient(to_left,#000_calc(100%-12px),transparent)] [&::-webkit-scrollbar]:hidden"
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be reachable by keyboard
          tabIndex={0}
        >
          {facts.install}
        </code>
        <CopyButton label={`Copy install command for ${facts.id}`} text={facts.install} onStatus={setStatus} />
        <output aria-live="polite" className="sr-only">
          {status}
        </output>
      </div>
      <span aria-hidden className="mt-auto inline-flex items-center gap-1.5 text-sm font-medium text-primary">
        {where}
        {entry.live ? (
          <ArrowRightIcon className="size-3.5 rtl:-scale-x-100" />
        ) : (
          <ArrowUpRightIcon className="size-3.5 rtl:-scale-x-100" />
        )}
      </span>
    </article>
  );
}

/**
 * Every package as a card linking to its site (its folder on GitHub until the site is live), with its group, version,
 * `package.json` description and install command, filtered by group from the section's header.
 */
function PackageGridBody(): JSX.Element {
  const filter = useFilter();
  const packages = allPackageFacts().filter((facts) => filter === "All" || facts.group === filter);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
        {packages.map((facts) => (
          <PackageCard key={facts.id} facts={facts} />
        ))}
      </div>
      <p className="text-xs font-medium text-muted-foreground">Version and description from each package.json</p>
    </div>
  );
}

/**
 * @since 0.0.1
 */
export const PackageGrid: (() => JSX.Element) & SectionParts = Object.assign(PackageGridBody, {
  headerEnd: PackageFilter,
});
