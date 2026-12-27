import type { TagProps } from "@internal/docs-content/vocabulary";
import { ArrowRightIcon } from "lucide-react";
import type { JSX } from "react";

import { PRESETS_PATH } from "#data/preset-paths";
import { useMessages } from "#messages/context";
import { CAPTION_CODE_CLASS } from "#parts/code/code-styles";
import { OnGithub } from "#parts/on-github";
import { SiteLink } from "#parts/site-link";
import { browserFloor, floorOf, listOf, nodeFloor, peerFloor, peerNames } from "#site/package-facts";
import { allPackageFacts, ownPackageFacts, siteEntry } from "#site/site-config";
import { useSite } from "#site/site-context";

/**
 * Props for {@link Reference}.
 *
 * @since 0.0.1
 */
export type ReferenceProps = TagProps<"Reference">;

/**
 * A package home's way into its reference: a card that opens the API tab, or the Presets tab of a package that exports
 * presets, beside the package's records on GitHub.
 *
 * @since 0.0.1
 */
export function Reference({ description }: ReferenceProps): JSX.Element {
  const { config } = useSite();
  const { reference, tabs } = useMessages();
  const presetsTab = config.tabs.find((tab) => tab.url === PRESETS_PATH);
  const tab = presetsTab ?? config.tabs.find((candidate) => candidate.url === "/api");

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] items-start gap-4">
      {tab === undefined ? null : (
        <div className="flex flex-col gap-4">
          <SiteLink
            className="flex flex-col gap-4 rounded-xl bg-card p-4 text-card-foreground shadow-xs ring-1 ring-foreground/10 hover:shadow-md hover:ring-foreground/20 focus-visible:outline-2 focus-visible:outline-ring"
            to={tab.url}
          >
            <span className="text-base leading-snug font-medium">
              {presetsTab === undefined ? reference.api : reference.presets}
            </span>
            <span className="text-sm text-muted-foreground">{description}</span>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
              {reference.open(tabs[tab.id])}
              <ArrowRightIcon aria-hidden className="size-3.5 rtl:-scale-x-100" />
            </span>
          </SiteLink>
          <p className="text-xs font-medium text-muted-foreground">
            {presetsTab === undefined
              ? reference.generated(
                  <code className={CAPTION_CODE_CLASS}>dist/</code>,
                  [siteEntry(config.id).packageName, config.version].join(" "),
                )
              : reference.captured}
          </p>
        </div>
      )}
      <OnGithub className="max-w-xs" heading="h3" variant="rail" />
    </div>
  );
}

/**
 * What a reader needs beside the site's package: the peers it takes (React by its floor, another package by name), its
 * `engines.node`, the browsers its browser code supports when it has any, and the TypeScript every package is built and checked with, from the `typescript` peer the tooling
 * packages declare.
 *
 * @since 0.0.1
 */
export function Requirements(): JSX.Element | null {
  const { config } = useSite();
  const messages = useMessages();
  const { requirements } = messages;
  const packages = allPackageFacts();
  const own = ownPackageFacts(config.id);
  const node = own === undefined ? nodeFloor(packages) : floorOf(own.node);
  const typescript = peerFloor(packages, "typescript");
  const peers = own === undefined ? [] : peerNames(own.peers).filter((name) => name !== "typescript");
  const parts = [
    ...(peers.length === 0 ? [] : [requirements.peers(listOf(peers, messages), peers.length)]),
    ...(node === undefined ? [] : [requirements.node(node)]),
    ...(own?.runsInBrowser === false ? [] : [browserFloor(messages)]),
    ...(typescript === undefined ? [] : [requirements.typescript(typescript)]),
  ];

  return parts.length === 0 ? null : <p>{parts.join(" · ")}</p>;
}
