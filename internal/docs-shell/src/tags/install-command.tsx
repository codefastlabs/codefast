import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import type { TagProps } from "@internal/docs-content/vocabulary";
import type { JSX } from "react";
import { useState, useSyncExternalStore } from "react";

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
 * The install command in every package manager, one tab each; the choice is remembered across pages.
 */
export function InstallCommand({ dev = false, package: packageName }: InstallCommandProps): JSX.Element {
  const manager = useSyncExternalStore(subscribe, readManager, () => "pnpm" as const);
  const [status, setStatus] = useState("");

  return (
    <figure
      className="not-prose my-6 overflow-hidden rounded-xl border border-border bg-card"
      data-slot="install-command"
    >
      <Tabs
        value={manager}
        onValueChange={(value) => {
          const next = MANAGERS.find((candidate) => candidate === value);

          if (next) {
            writeManager(next);
          }
        }}
      >
        <div className="flex min-h-11 items-center justify-between gap-2 border-b border-border ps-2 pe-1.5 max-md:min-h-13">
          <TabsList aria-label="Package manager" variant="line">
            {MANAGERS.map((candidate) => (
              <TabsTrigger key={candidate} value={candidate}>
                {candidate}
              </TabsTrigger>
            ))}
          </TabsList>
          <CopyButton label="Copy install command" text={command(manager, packageName, dev)} onStatus={setStatus} />
        </div>
        {MANAGERS.map((candidate) => (
          <TabsContent key={candidate} value={candidate}>
            <pre
              aria-label={`${candidate} install command`}
              className="overflow-x-auto p-4 font-mono text-[13px] leading-6"
              // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be reachable by keyboard
              tabIndex={0}
            >
              <code>
                <span aria-hidden className="text-muted-foreground select-none">
                  ${" "}
                </span>
                {command(candidate, packageName, dev)}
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
