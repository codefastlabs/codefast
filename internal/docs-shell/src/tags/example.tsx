import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import type { InjectedTagProps, TagProps } from "@internal/docs-content/vocabulary";
import { CheckIcon, FileCodeIcon, XIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";
import { useState } from "react";

import { ExternalLinkLabel } from "#components/external-link-label";
import { githubBlobUrl } from "#github";
import { siteEntry } from "#site-config";
import { useSite } from "#site-context";
import { BareCodeContext, CodeBlock } from "#tags/code-block";
import { CopyButton } from "#tags/copy-button";

type InjectedExampleProps = InjectedTagProps["Example"];

/**
 * Props for {@link Example}: what the page wrote, what the compiler injected, and the highlighted code as children.
 */
export interface ExampleProps extends TagProps<"Example">, InjectedExampleProps {
  readonly children?: ReactNode;
}

type Panel = "code" | "output";

const RULE = /^═+$/;

/**
 * One line of captured output as the console helper wrote it: banner titles and `▸` sections in bold, and the `✓`/`✗`
 * markers as icons with their meaning kept for screen readers.
 */
function OutputLine({ line, title }: { readonly line: string; readonly title: boolean }): ReactNode {
  if (title || line.startsWith("▸ ")) {
    return <strong className="font-semibold">{line}</strong>;
  }

  const marker = /^(\s*)([✓✗]) (.*)$/.exec(line);

  if (marker === null) {
    return line;
  }

  const [, indent = "", symbol, rest = ""] = marker;
  const passed = symbol === "✓";
  const Icon = passed ? CheckIcon : XIcon;

  return (
    <>
      {indent}
      <Icon aria-hidden className={`inline size-3.5 align-[-2px] ${passed ? "text-success" : "text-destructive"}`} />
      <span className="sr-only">{passed ? "Passed:" : "Failed:"}</span> {rest}
    </>
  );
}

function CapturedOutput({ output }: { readonly output: string }): JSX.Element {
  const lines = output.split("\n");

  return (
    <pre
      aria-label="Captured output, scrollable"
      className="overflow-x-auto p-4 font-mono text-[13px] leading-6"
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be reachable by keyboard
      tabIndex={0}
    >
      <code>
        {lines.map((line, index) => (
          <span key={index} className="block min-h-6">
            <OutputLine line={line} title={RULE.test(lines[index - 1] ?? "") && RULE.test(lines[index + 1] ?? "")} />
          </span>
        ))}
      </code>
    </pre>
  );
}

/**
 * A runnable example: the command that runs it, its code (or one region) beside the output captured from it, where
 * both come from, and its walkthrough on GitHub when it has one.
 *
 * @remarks
 * The code is the example's `main.ts` and the output its committed `output.txt`, which `pnpm check` keeps in step with
 * a fresh run; neither is written into the page.
 */
export function Example({ children, code, name, output, path, readme, region }: ExampleProps): JSX.Element {
  const { config } = useSite();
  const [panel, setPanel] = useState<Panel>("output");
  const [status, setStatus] = useState("");
  const packageName = siteEntry(config.id).packageName ?? "";
  // Paths are shown from the package folder, where the run command is typed.
  const fromPackage = path.replace(/^packages\/[^/]+\//, "");
  const run = `npx tsx ${fromPackage}/main.ts`;

  return (
    <div className="not-prose flex flex-col gap-5">
      <CodeBlock className="my-0" code={run} label="shell">
        <pre
          aria-label="Run command, scrollable"
          className="overflow-x-auto p-4 font-mono text-[13px] leading-6"
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be reachable by keyboard
          tabIndex={0}
        >
          <code>{run}</code>
        </pre>
      </CodeBlock>
      <figure className="overflow-hidden rounded-xl border border-border bg-card" data-slot="example">
        <Tabs
          value={panel}
          onValueChange={(value) => {
            setPanel(value === "code" ? "code" : "output");
          }}
        >
          <div className="flex min-h-11 items-center justify-between gap-2 border-b border-border ps-2 pe-1.5 max-md:min-h-13">
            <TabsList aria-label={`Example ${name}`} variant="line">
              <TabsTrigger value="code">main.ts</TabsTrigger>
              <TabsTrigger value="output">Output</TabsTrigger>
            </TabsList>
            <CopyButton
              label={panel === "code" ? "Copy code" : "Copy output"}
              text={panel === "code" ? code : output}
              onStatus={setStatus}
            />
          </div>
          <TabsContent value="code">
            <BareCodeContext value>{children}</BareCodeContext>
          </TabsContent>
          <TabsContent value="output">
            <CapturedOutput output={output} />
          </TabsContent>
        </Tabs>
        <output aria-live="polite" className="sr-only">
          {status}
        </output>
      </figure>
      <p className="-mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
        <FileCodeIcon aria-hidden className="mt-0.5 size-3 shrink-0" />
        {panel === "code" ? (
          <span>
            From <code className="font-mono">{fromPackage}/main.ts</code>
            {region === undefined ? null : (
              <>
                {" "}
                · region <code className="font-mono">{region}</code>
              </>
            )}
          </span>
        ) : (
          <span>
            Captured from <code className="font-mono">{fromPackage}</code> · {packageName} {config.version} · exit 0
          </span>
        )}
      </p>
      {readme === undefined ? null : (
        <a
          className="flex flex-col items-start gap-1 rounded-xl p-4 ring-1 ring-foreground/10 hover:bg-muted/50 hover:ring-foreground/20"
          href={githubBlobUrl(config.ref, readme)}
        >
          <span className="text-xs font-medium text-muted-foreground">
            On GitHub · {packageName} {config.version}
          </span>
          <span className="text-sm font-medium">
            Full walkthrough on GitHub
            <ExternalLinkLabel />
          </span>
          <span className="text-sm text-muted-foreground">{readme.replace(/^packages\/[^/]+\//, "")}</span>
        </a>
      )}
    </div>
  );
}
