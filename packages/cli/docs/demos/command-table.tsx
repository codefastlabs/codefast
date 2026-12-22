import type { JSX } from "react";

import reference from "../commands.json" with { type: "json" };
import { ScrollRegion } from "./scroll-region";

/**
 * Every command and what it does, writers first, from the reference `describeCommands()` gives.
 */
export default function CommandTable(): JSX.Element {
  const commands = [
    ...reference.commands.filter((command) => command.group === "write"),
    ...reference.commands.filter((command) => command.group === "audit"),
  ];
  const writers = commands.filter((command) => command.group === "write").length;
  const audits = commands.filter((command) => command.name.startsWith("audit:")).length;

  return (
    <div className="flex flex-col gap-2">
      <ScrollRegion
        aria-label="Commands, scrolls sideways"
        as="section"
        className="overflow-x-auto rounded-xl border border-border"
      >
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="px-4 py-2.5 text-start font-medium whitespace-nowrap" scope="col">
                Command
              </th>
              <th className="px-4 py-2.5 text-start font-medium" scope="col">
                What it does
              </th>
            </tr>
          </thead>
          <tbody>
            {commands.map((command) => (
              <tr key={command.name}>
                <td className="border-t border-border px-4 py-2.5 align-top">
                  <a
                    className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.875em] whitespace-nowrap text-primary hover:underline hover:underline-offset-4"
                    href={`/commands/${command.name.replaceAll(":", "-")}`}
                  >
                    {command.name}
                  </a>
                </td>
                <td className="border-t border-border px-4 py-2.5 align-top text-muted-foreground">
                  {command.description}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollRegion>
      <p className="text-xs text-muted-foreground">
        {writers} commands that write, and <code className="font-mono">audit</code> with its {audits} audits · Generated
        from <code className="font-mono">describeCommands()</code> by docs-capture
      </p>
    </div>
  );
}
