import { cn } from "@codefast/ui/lib/utils";
import type { CommandCapture } from "@internal/docs-capture/model";
import type { JSX, ReactNode } from "react";
import { useState } from "react";

import { commandCaptures, commandGroupTitle, commandList } from "#command-loader";
import { CodeBlock } from "#components/code/code-block";
import { CodePre } from "#components/code/code-pre";
import { CAPTION_CODE_CLASS, INLINE_CODE_CLASS } from "#components/code/code-styles";
import { CodeTabs } from "#components/code/code-tabs";
import { DocsFrame } from "#components/docs-frame";
import { Pager } from "#components/docs-pager";
import { REFERENCE_H2_CLASS, SourceCaption, SourceFileRow } from "#components/reference-parts";
import { SiteLink } from "#components/site-link";
import { CELL_CODE_CLASS, MobileLabel, StackedTable } from "#components/stacked-table";
import { githubEditUrl } from "#github";

/**
 * The guides a command page sends a reader to for what every command shares.
 */
const GUIDES: Readonly<Record<"config" | "exitCodes", { readonly label: string; readonly url: string }>> = {
  config: { label: "Configure the CLI", url: "/guides/how-to/configure-the-cli" },
  exitCodes: { label: "Read JSON output and exit codes", url: "/guides/how-to/read-json-output-and-exit-codes" },
};

const TOC = [
  { depth: 2 as const, id: "usage", title: "Usage" },
  { depth: 2 as const, id: "output", title: "Output" },
  { depth: 2 as const, id: "options", title: "Arguments and options" },
  { depth: 2 as const, id: "exit-codes", title: "Exit codes and config" },
];

/**
 * What the CLI's report marks mean, for a screen reader; each mark stays on screen as the CLI printed it.
 */
const MARKS: Readonly<Record<string, { readonly label: string; readonly tone: string }>> = {
  "✓": { label: "Unchanged:", tone: "text-success" },
  "✗": { label: "Failed:", tone: "text-destructive" },
  "✎": { label: "Changed:", tone: "text-muted-foreground" },
  "○": { label: "Skipped:", tone: "text-muted-foreground" },
};

// A summary line names its command (`✓ since:stamp: …`); on it, ✓ means the run passed, not a package left unchanged.
const SUMMARY = /^[✓✗] [a-z-]+(?::[a-z-]+)?: /;
const PASSED = { label: "Passed:", tone: "text-success" };

function ReportLine({ line }: { readonly line: string }): ReactNode {
  const marked = /^(\s*)([✓✗✎○])( .*)$/.exec(line);

  if (marked === null) {
    return line;
  }

  const [, indent = "", mark = "", rest = ""] = marked;
  const meaning = mark === "✓" && SUMMARY.test(line.trimStart()) ? PASSED : MARKS[mark];

  return (
    <>
      {indent}
      <span className={meaning?.tone}>
        <span aria-hidden>{mark}</span>
        <span className="sr-only">{meaning?.label}</span>
      </span>
      {rest}
    </>
  );
}

// A `--json` capture is one line; it is shown indented, the same document, so a reader can follow its fields.
function indentedJson(output: string): string {
  try {
    return JSON.stringify(JSON.parse(output), null, 2);
  } catch {
    return output;
  }
}

interface CapturedRunProps extends Pick<CommandCapture, "args"> {
  readonly json: boolean;
  /** The report as printed, or the JSON document indented. */
  readonly text: string;
}

/** One captured run: the command as it was typed, then what it printed. */
function CapturedRun({ args, json, text }: CapturedRunProps): JSX.Element {
  const lines = text.split("\n");

  return (
    <CodePre aria-label={json ? "JSON output, scrollable" : "Captured report, scrollable"}>
      <code>
        <span className="block min-h-6">
          <span aria-hidden className="text-muted-foreground select-none">
            ${" "}
          </span>
          codefast {args.join(" ")}
        </span>
        {lines.map((line, index) => (
          <span key={index} className="block min-h-6">
            {json ? line : <ReportLine line={line} />}
          </span>
        ))}
      </code>
    </CodePre>
  );
}

function Output({ name }: { readonly name: string }): JSX.Element | null {
  const captures = commandCaptures(name);
  const [panel, setPanel] = useState<"json" | "report">(captures.report === undefined ? "json" : "report");
  const shown = captures[panel];

  if (shown === undefined) {
    return null;
  }

  return (
    <>
      <h2 className={REFERENCE_H2_CLASS} id="output">
        Output
      </h2>
      <CodeTabs
        aria-label="Output format"
        data-slot="command-output"
        tabs={(["report", "json"] as const).flatMap((format) => {
          const capture = captures[format];

          if (capture === undefined) {
            return [];
          }

          const json = format === "json";
          const text = json ? indentedJson(capture.output.trimEnd()) : capture.output.replace(/^\n|\n$/g, "");

          return {
            content: <CapturedRun args={capture.args} json={json} text={text} />,
            copyLabel: "Copy output",
            label: json ? <span className="font-mono">--json</span> : "Report",
            text,
            value: format,
          };
        })}
        value={panel}
        onValueChange={setPanel}
      />
      <SourceCaption>
        Captured by docs-capture from a sample project
        {panel === "json" ? " with --json · root and elapsed time fixed for the capture · indented here" : null}
        {panel === "report" ? " · elapsed time fixed for the capture" : null} · exit {shown.exitCode}
      </SourceCaption>
    </>
  );
}

/**
 * A command's page: its usage, a captured run as a report and as `--json`, its arguments and options, and where its
 * exit codes and config are explained; the description, usage and options come from `describeCommands()`.
 *
 * @remarks
 * The page has no Markdown twin, so it carries no "Copy page" actions.
 *
 * @since 0.0.1
 */
export function CommandPage({ name }: { readonly name: string }): JSX.Element | null {
  const list = commandList();
  const index = list.findIndex((candidate) => candidate.name === name);
  const command = list[index];

  if (command === undefined) {
    return null;
  }

  const group = commandGroupTitle(command.group);
  const neighbour = (offset: number) => {
    const entry = list[index + offset];

    return entry === undefined ? undefined : { label: entry.name, url: entry.url };
  };
  const usage = `codefast ${command.name} [options] [target]`;

  return (
    <DocsFrame
      crumbs={{ section: ["Commands", group], title: command.name }}
      editUrl={githubEditUrl(command.source)}
      section="Commands"
      toc={TOC}
    >
      <header className="flex flex-col gap-3">
        <p className="text-xs font-medium text-muted-foreground" data-pagefind-ignore="">
          {group} command
        </p>
        <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">{command.name}</h1>
        <p className="text-lg text-pretty text-muted-foreground">{command.description}</p>
      </header>
      <SourceFileRow source={command.source} />
      <SourceCaption>
        Generated from <code className={CAPTION_CODE_CLASS}>describeCommands()</code>: the description, usage, target
        and options on this page
      </SourceCaption>

      <h2 className={REFERENCE_H2_CLASS} id="usage">
        Usage
      </h2>
      <CodeBlock code={usage} copyLabel="Copy usage" label="Usage">
        <CodePre aria-label="Usage, scrollable">
          <code>{usage}</code>
        </CodePre>
      </CodeBlock>

      <Output name={command.name} />

      <h2 className={REFERENCE_H2_CLASS} id="options">
        Arguments and options
      </h2>
      <StackedTable label="Arguments and options">
        <caption className="sr-only">From describeCommands()</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Kind</th>
            <th scope="col">What it does</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code className={cn(CELL_CODE_CLASS, "whitespace-nowrap")}>target</code>
            </td>
            <td>
              <MobileLabel>Kind</MobileLabel>
              argument, optional
            </td>
            <td>
              <MobileLabel>What it does</MobileLabel>
              {command.target.help}
            </td>
          </tr>
          {command.options.map((option) => (
            <tr key={option.flags}>
              <td>
                <code className={cn(CELL_CODE_CLASS, "whitespace-nowrap")}>{option.flags}</code>
              </td>
              <td>
                <MobileLabel>Kind</MobileLabel>
                {option.value === undefined ? "flag" : "option"}
              </td>
              <td>
                <MobileLabel>What it does</MobileLabel>
                {option.help}
              </td>
            </tr>
          ))}
        </tbody>
      </StackedTable>
      <SourceCaption>
        Generated from <code className={CAPTION_CODE_CLASS}>describeCommands()</code>
      </SourceCaption>

      <h2 className={REFERENCE_H2_CLASS} id="exit-codes">
        Exit codes and config
      </h2>
      <p className="leading-7">
        Every command shares the same exit codes:{" "}
        <SiteLink className="text-primary underline underline-offset-4" to={GUIDES.exitCodes.url}>
          {GUIDES.exitCodes.label}
        </SiteLink>
        .
        {command.configKey === undefined ? null : (
          <>
            {" "}
            Its key in <code className={INLINE_CODE_CLASS}>codefast.config.ts</code> is{" "}
            <code className={INLINE_CODE_CLASS}>{command.configKey}</code>:{" "}
            <SiteLink className="text-primary underline underline-offset-4" to={GUIDES.config.url}>
              {GUIDES.config.label}
            </SiteLink>
            .
          </>
        )}
      </p>

      <div data-pagefind-ignore="">
        <Pager next={neighbour(1)} previous={neighbour(-1)} />
      </div>
    </DocsFrame>
  );
}
