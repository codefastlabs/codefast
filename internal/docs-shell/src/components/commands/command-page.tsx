import { cn } from "@codefast/ui/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import { Link } from "@tanstack/react-router";
import { FileCodeIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";
import { useState } from "react";
import type { CommandCapture } from "virtual:docs-shell/commands";

import { CAPTION_CODE_CLASS, CODE_FRAME_CLASS, CODE_HEAD_CLASS, CODE_PRE_CLASS, INLINE_CODE_CLASS } from "#code-styles";
import { commandCaptures, commandGroupTitle, commandList } from "#command-loader";
import { DocsFrame } from "#components/docs-frame";
import { Pager } from "#components/docs-pager";
import { ExternalLinkLabel } from "#components/external-link-label";
import { ScrollRegion } from "#components/scroll-region";
import { githubBlobUrl, githubEditUrl } from "#github";
import { useSite } from "#site-context";
import { CodeBlock } from "#tags/code-block";
import { CopyButton } from "#tags/copy-button";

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

const H2_CLASS = "mt-3 scroll-mt-[calc(var(--header-height)+1.5rem)] text-2xl font-semibold tracking-tight";

/**
 * What the CLI's report marks mean, for a screen reader; each mark stays on screen as the CLI printed it.
 */
const MARKS: Readonly<Record<string, { readonly label: string; readonly tone: string }>> = {
  "✓": { label: "Passed:", tone: "text-success" },
  "✗": { label: "Failed:", tone: "text-destructive" },
  "✎": { label: "Changed:", tone: "text-muted-foreground" },
  "○": { label: "Skipped:", tone: "text-muted-foreground" },
};

function ReportLine({ line }: { readonly line: string }): ReactNode {
  const marked = /^(\s*)([✓✗✎○])( .*)$/.exec(line);

  if (marked === null) {
    return line;
  }

  const [, indent = "", mark = "", rest = ""] = marked;
  const meaning = MARKS[mark];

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

function SourceCaption({ children }: { readonly children: ReactNode }): JSX.Element {
  return (
    <p className="-mt-3 flex items-start gap-1.5 text-xs text-muted-foreground" data-pagefind-ignore="">
      <FileCodeIcon aria-hidden className="mt-0.5 size-3 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

function CapturedRun({ capture, json }: { readonly capture: CapturedPanel; readonly json: boolean }): JSX.Element {
  const lines = capture.text.split("\n");

  return (
    <ScrollRegion
      as="pre"
      aria-label={json ? "JSON output, scrollable" : "Captured report, scrollable"}
      className={CODE_PRE_CLASS}
    >
      <code>
        <span className="block min-h-6">
          <span aria-hidden className="text-muted-foreground select-none">
            ${" "}
          </span>
          codefast {capture.capture.args.join(" ")}
        </span>
        {lines.map((line, index) => (
          <span key={index} className="block min-h-6">
            {json ? line : <ReportLine line={line} />}
          </span>
        ))}
      </code>
    </ScrollRegion>
  );
}

interface CapturedPanel {
  readonly capture: CommandCapture;
  /** What the panel shows and copies: the report as printed, or the JSON document indented. */
  readonly text: string;
}

function Output({ name }: { readonly name: string }): JSX.Element | null {
  const { json, report } = commandCaptures(name);
  const [panel, setPanel] = useState<"json" | "report">(report === undefined ? "json" : "report");
  const [status, setStatus] = useState("");
  const panels = {
    json: json === undefined ? undefined : { capture: json, text: indentedJson(json.output.trimEnd()) },
    report: report === undefined ? undefined : { capture: report, text: report.output.replace(/^\n|\n$/g, "") },
  };
  const shown = panels[panel];

  if (shown === undefined) {
    return null;
  }

  return (
    <>
      <h2 className={H2_CLASS} id="output">
        Output
      </h2>
      <figure className={cn("not-prose", CODE_FRAME_CLASS)} data-slot="command-output">
        <Tabs
          value={panel}
          onValueChange={(value) => {
            setPanel(value === "json" ? "json" : "report");
          }}
        >
          <div className={`${CODE_HEAD_CLASS} ps-1`}>
            <TabsList aria-label="Output format" variant="line">
              {panels.report === undefined ? null : (
                <TabsTrigger className="hit-area" value="report">
                  Report
                </TabsTrigger>
              )}
              {panels.json === undefined ? null : (
                <TabsTrigger className="hit-area font-mono" value="json">
                  --json
                </TabsTrigger>
              )}
            </TabsList>
            <CopyButton label="Copy output" text={shown.text} onStatus={setStatus} />
          </div>
          {panels.report === undefined ? null : (
            <TabsContent value="report">
              <CapturedRun capture={panels.report} json={false} />
            </TabsContent>
          )}
          {panels.json === undefined ? null : (
            <TabsContent value="json">
              <CapturedRun capture={panels.json} json />
            </TabsContent>
          )}
        </Tabs>
        <output aria-live="polite" className="sr-only">
          {status}
        </output>
      </figure>
      <SourceCaption>
        Captured by docs-capture from a sample project
        {panel === "json" ? " with --json · root and elapsed time fixed for the capture · indented here" : null}
        {panel === "report" ? " · elapsed time fixed for the capture" : null} · exit {shown.capture.exitCode}
      </SourceCaption>
    </>
  );
}

const TABLE_CLASS =
  "w-full text-sm [&_td]:border-t [&_td]:border-border [&_td]:px-4 [&_td]:py-2.5 [&_td]:align-top [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-start [&_th]:font-medium [&_th]:whitespace-nowrap " +
  // Below 768px each row stacks into a card, every cell under the label its column heading gives it.
  "max-md:[&_tbody]:block max-md:[&_td]:block max-md:[&_td]:border-0 max-md:[&_td]:py-1 max-md:[&_td]:before:block max-md:[&_td]:before:text-xs max-md:[&_td]:before:font-medium max-md:[&_td]:before:text-muted-foreground max-md:[&_td]:before:content-[attr(data-label)] max-md:[&_thead]:sr-only max-md:[&_tr]:block max-md:[&_tr]:border-t max-md:[&_tr]:border-border max-md:[&_tr]:py-1.5 max-md:[&_tr:first-child]:border-0";

/**
 * A command's page: its usage, a captured run as a report and as `--json`, its arguments and options, and where its
 * exit codes and config are explained; the description, usage and options come from `describeCommands()`.
 *
 * @remarks
 * The page has no Markdown twin, so it carries no "Copy page" actions.
 */
export function CommandPage({ name }: { readonly name: string }): JSX.Element | null {
  const { config } = useSite();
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
  const slash = command.source.lastIndexOf("/") + 1;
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
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border pb-5" data-pagefind-ignore="">
        <a
          className="relative ms-auto font-mono text-xs wrap-anywhere text-muted-foreground before:absolute before:-inset-x-1 before:-inset-y-3.5 hover:text-foreground"
          href={githubBlobUrl(config.ref, command.source)}
        >
          {command.source.slice(0, slash)}
          <span className="whitespace-nowrap">
            {command.source.slice(slash)}
            <ExternalLinkLabel />
          </span>
        </a>
      </div>
      <SourceCaption>
        Generated from <code className={CAPTION_CODE_CLASS}>describeCommands()</code>: the description, usage, target
        and options on this page
      </SourceCaption>

      <h2 className={H2_CLASS} id="usage">
        Usage
      </h2>
      <CodeBlock code={usage} copyLabel="Copy usage" label="Usage">
        <ScrollRegion as="pre" aria-label="Usage, scrollable" className={CODE_PRE_CLASS}>
          <code>{usage}</code>
        </ScrollRegion>
      </CodeBlock>

      <Output name={command.name} />

      <h2 className={H2_CLASS} id="options">
        Arguments and options
      </h2>
      <ScrollRegion
        as="section"
        aria-label="Arguments and options, scrolls sideways"
        className="not-prose overflow-x-auto rounded-xl border border-border"
      >
        <table className={TABLE_CLASS}>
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
              <td data-label="Name">
                <code className={cn(INLINE_CODE_CLASS, "whitespace-nowrap")}>target</code>
              </td>
              <td data-label="Kind">argument, optional</td>
              <td data-label="What it does">{command.target.help}</td>
            </tr>
            {command.options.map((option) => (
              <tr key={option.flags}>
                <td data-label="Name">
                  <code className={cn(INLINE_CODE_CLASS, "whitespace-nowrap")}>{option.flags}</code>
                </td>
                <td data-label="Kind">{option.value === undefined ? "flag" : "option"}</td>
                <td data-label="What it does">{option.help}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollRegion>
      <SourceCaption>
        Generated from <code className={CAPTION_CODE_CLASS}>describeCommands()</code>
      </SourceCaption>

      <h2 className={H2_CLASS} id="exit-codes">
        Exit codes and config
      </h2>
      <p className="leading-7">
        Every command shares the same exit codes:{" "}
        <Link className="text-primary underline underline-offset-4" to={GUIDES.exitCodes.url}>
          {GUIDES.exitCodes.label}
        </Link>
        .
        {command.configKey === undefined ? null : (
          <>
            {" "}
            Its key in <code className={INLINE_CODE_CLASS}>codefast.config.ts</code> is{" "}
            <code className={INLINE_CODE_CLASS}>{command.configKey}</code>:{" "}
            <Link className="text-primary underline underline-offset-4" to={GUIDES.config.url}>
              {GUIDES.config.label}
            </Link>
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
