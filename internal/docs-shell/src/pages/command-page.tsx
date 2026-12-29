import { cn } from "@codefast/ui/lib/utils";
import type { CommandCapture } from "@internal/docs-capture/model";
import type { JSX, ReactNode } from "react";
import { useState } from "react";

import { commandCaptures, commandGroupTitle, commandList } from "#data/command-loader";
import { DocsFrame } from "#frame/docs-frame";
import { Pager } from "#frame/pager";
import { CodeBlock } from "#parts/code/code-block";
import { CodePre } from "#parts/code/code-pre";
import { CAPTION_CODE_CLASS, INLINE_CODE_CLASS } from "#parts/code/code-styles";
import { CodeTabs } from "#parts/code/code-tabs";
import { EnglishContent } from "#parts/english-content";
import { REFERENCE_H2_CLASS, SourceCaption, SourceFileRow } from "#parts/reference-parts";
import { SiteLink } from "#parts/site-link";
import { CELL_CODE_CLASS, MobileLabel, StackedTable } from "#parts/stacked-table";
import { githubEditUrl } from "#site/github";

/**
 * The guides a command page sends a reader to for what every command shares.
 */
const GUIDES: Readonly<Record<"config" | "exitCodes", { readonly label: string; readonly url: string }>> = {
  config: { label: "Configure the CLI", url: "/guides/how-to/configure-the-cli" },
  exitCodes: { label: "Read JSON output and exit codes", url: "/guides/how-to/read-json-output-and-exit-codes" },
};

const RELEASE = { label: "Prepare a package for publishing", url: "/guides/how-to/prepare-a-release" };

/** The guide that each writing command is part of. */
const WRITING_GUIDES: Readonly<Record<string, { readonly label: string; readonly url: string } | undefined>> = {
  "exports:generate": { label: "Keep exports in step with the build", url: "/guides/how-to/generate-exports" },
  "publish:prepare": RELEASE,
  "since:stamp": RELEASE,
};

/** The guide that says what a command is for; an audit has a section of its own on the page of them all. */
function guideOf(command: string): { readonly label: string; readonly url: string } | undefined {
  if (!command.startsWith("audit")) {
    return WRITING_GUIDES[command];
  }

  const section = command.includes(":") ? `#${command.replace(":", "")}` : "";

  return { label: "What each audit looks for", url: `/guides/explanation/what-each-audit-looks-for${section}` };
}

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
  const command = list.find((candidate) => candidate.name === name);

  if (command === undefined) {
    return null;
  }

  const group = commandGroupTitle(command.group);
  const guide = guideOf(command.name);
  const usage = `codefast ${command.name} [options] [target]`;

  return (
    <EnglishContent>
      <DocsFrame
        editUrl={githubEditUrl(command.source)}
        eyebrow={`${group} command`}
        lead={command.description}
        section={["Commands", group]}
        title={command.name}
        toc={TOC}
      >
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
          <caption className="sr-only">Arguments and options</caption>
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
          {guide === undefined ? null : (
            <>
              {" "}
              Its guide is{" "}
              <SiteLink className="text-primary underline underline-offset-4" to={guide.url}>
                {guide.label}
              </SiteLink>
              .
            </>
          )}
        </p>

        <Pager pages={list.map((entry) => ({ label: entry.name, url: entry.url }))} url={command.url} />
      </DocsFrame>
    </EnglishContent>
  );
}
