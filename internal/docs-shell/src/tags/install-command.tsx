import type { TagProps } from "@internal/docs-content/vocabulary";
import type { JSX } from "react";
import { useSyncExternalStore } from "react";

import { useMessages } from "#messages/context";
import { CodePre } from "#parts/code/code-pre";
import { CodeTabs } from "#parts/code/code-tabs";
import { PACKAGE_MANAGER_STORAGE_KEY } from "#privacy/preferences";
import { installPackages } from "#site/package-facts";
import { allPackageFacts, siteEntry } from "#site/site-config";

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
  const { install } = useMessages();
  const packages = [...new Set(packageName.split(" ").flatMap((name) => withPeers(name, dev)))].join(" ");
  const manager = useSyncExternalStore(subscribe, readManager, () => "pnpm" as const);

  return (
    <CodeTabs
      aria-label={install.managers}
      data-slot="install-command"
      tabs={MANAGERS.map((candidate) => {
        const text = command(candidate, packages, dev);

        return {
          content: (
            <CodePre aria-label={install.command(candidate)}>
              <code>
                <span aria-hidden className="text-muted-foreground select-none">
                  ${" "}
                </span>
                {text}
              </code>
            </CodePre>
          ),
          copyLabel: install.copy,
          label: candidate,
          text,
          value: candidate,
        };
      })}
      value={manager}
      onValueChange={writeManager}
    />
  );
}
