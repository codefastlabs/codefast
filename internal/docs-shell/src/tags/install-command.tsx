import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import type { TagProps } from "@internal/docs-content/vocabulary";
import type { JSX } from "react";
import { useState, useSyncExternalStore } from "react";

import { CODE_FRAME_CLASS, CODE_HEAD_CLASS, CODE_PRE_CLASS } from "#code-styles";
import { ScrollRegion } from "#components/scroll-region";
import { installPackages } from "#package-facts";
import { PACKAGE_MANAGER_STORAGE_KEY } from "#preferences";
import { allPackageFacts, siteEntry } from "#site-config";
import { CopyButton } from "#tags/copy-button";

/**
 * Props for {@link InstallCommand}.
 *
 * @since 0.0.1
 */
export type InstallCommandProps = TagProps<"InstallCommand">;

const MANAGERS = ["pnpm", "npm", "yarn", "bun"] as const;

type PackageManager = (typeof MANAGERS)[number];

const listeners = new Set<() => void>();

function readManager(): PackageManager {
  try {
    const stored = globalThis.localStorage.getItem(PACKAGE_MANAGER_STORAGE_KEY);

    return MANAGERS.find((manager) => manager === stored) ?? "pnpm";
  } catch {
    return "pnpm";
  }
}

function writeManager(manager: PackageManager): void {
  try {
    globalThis.localStorage.setItem(PACKAGE_MANAGER_STORAGE_KEY, manager);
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

function withPeers(packageName: string, dev: boolean): Array<string> {
  const facts = allPackageFacts().find((candidate) => siteEntry(candidate.id).packageName === packageName);

  return installPackages(packageName, facts?.peers ?? [], dev);
}

/**
 * The install command in every package manager, one tab each; the choice is remembered across pages. `package` names one
 * package, or several that are installed together, one space apart. A `@codefast/*`
 * package installs with the peers {@link installPackages} adds, as its Markdown twin and the hub's cards list them.
 *
 * @since 0.0.1
 */
export function InstallCommand({ dev = false, package: packageName }: InstallCommandProps): JSX.Element {
  const packages = [...new Set(packageName.split(" ").flatMap((name) => withPeers(name, dev)))].join(" ");
  const manager = useSyncExternalStore(subscribe, readManager, () => "pnpm" as const);
  const [status, setStatus] = useState("");

  return (
    <figure className={`not-prose ${CODE_FRAME_CLASS}`} data-slot="install-command">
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
              <TabsTrigger className="hit-area" key={candidate} value={candidate}>
                {candidate}
              </TabsTrigger>
            ))}
          </TabsList>
          <CopyButton label="Copy install command" text={command(manager, packages, dev)} onStatus={setStatus} />
        </div>
        {MANAGERS.map((candidate) => (
          <TabsContent key={candidate} value={candidate}>
            <ScrollRegion as="pre" aria-label={`${candidate} install command`} className={CODE_PRE_CLASS}>
              <code>
                <span aria-hidden className="text-muted-foreground select-none">
                  ${" "}
                </span>
                {command(candidate, packages, dev)}
              </code>
            </ScrollRegion>
          </TabsContent>
        ))}
      </Tabs>
      <output aria-live="polite" className="sr-only">
        {status}
      </output>
    </figure>
  );
}
