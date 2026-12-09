import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import type { TagProps } from "@internal/docs-content/vocabulary";
import type { JSX } from "react";
import { useState, useSyncExternalStore } from "react";

import { CODE_FRAME_CLASS, CODE_HEAD_CLASS, CODE_PRE_CLASS } from "#code-styles";
import { installedPackages } from "#package-facts";
import { ownPackageFacts, siteEntry } from "#site-config";
import { useSite } from "#site-context";
import { CopyButton } from "#tags/copy-button";

/**
 * Props for {@link InstallCommand}.
 */
export type InstallCommandProps = TagProps<"InstallCommand">;

const MANAGERS = ["pnpm", "npm", "yarn", "bun"] as const;

type PackageManager = (typeof MANAGERS)[number];

const STORAGE_KEY = "codefast-package-manager";
const listeners = new Set<() => void>();

function readManager(): PackageManager {
  try {
    const stored = globalThis.localStorage.getItem(STORAGE_KEY);

    return MANAGERS.find((manager) => manager === stored) ?? "pnpm";
  } catch {
    return "pnpm";
  }
}

function writeManager(manager: PackageManager): void {
  try {
    globalThis.localStorage.setItem(STORAGE_KEY, manager);
  } catch {
    /* storage blocked: the choice still applies on this page */
  }

  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function command(manager: PackageManager, packageName: string, dev: boolean): string {
  const flag = dev ? " -D" : "";

  return manager === "npm" ? `npm install${flag} ${packageName}` : `${manager} add${flag} ${packageName}`;
}

/**
 * The install command in every package manager, one tab each; the choice is remembered across pages. The site's own
 * package installs with its required peers apart from React's, as the hub's package cards list them.
 */
export function InstallCommand({ dev = false, package: packageName }: InstallCommandProps): JSX.Element {
  const { config } = useSite();
  const own = ownPackageFacts(config.id);
  // The site's own package installs with the peers a project adds by hand, from its `package.json`.
  const packages =
    own !== undefined && packageName === siteEntry(config.id).packageName
      ? installedPackages(own.install).join(" ")
      : packageName;
  const manager = useSyncExternalStore(subscribe, readManager, () => "pnpm" as const);
  const [status, setStatus] = useState("");

  return (
    <figure className={`not-prose my-6 ${CODE_FRAME_CLASS}`} data-slot="install-command">
      <Tabs
        value={manager}
        onValueChange={(value) => {
          const next = MANAGERS.find((candidate) => candidate === value);

          if (next) {
            writeManager(next);
          }
        }}
      >
        <div className={`${CODE_HEAD_CLASS} ps-1`}>
          <TabsList aria-label="Package manager" variant="line">
            {MANAGERS.map((candidate) => (
              <TabsTrigger key={candidate} value={candidate}>
                {candidate}
              </TabsTrigger>
            ))}
          </TabsList>
          <CopyButton label="Copy install command" text={command(manager, packages, dev)} onStatus={setStatus} />
        </div>
        {MANAGERS.map((candidate) => (
          <TabsContent key={candidate} value={candidate}>
            <pre
              aria-label={`${candidate} install command`}
              className={CODE_PRE_CLASS}
              // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be reachable by keyboard
              tabIndex={0}
            >
              <code>
                <span aria-hidden className="text-muted-foreground select-none">
                  ${" "}
                </span>
                {command(candidate, packages, dev)}
              </code>
            </pre>
          </TabsContent>
        ))}
      </Tabs>
      <output aria-live="polite" className="sr-only">
        {status}
      </output>
    </figure>
  );
}
