import type { ComponentType, JSX, ReactNode } from "react";
import { useId, useState } from "react";

import packageJson from "../../package.json" with { type: "json" };
import diagnostics from "../captures/diagnostics.json" with { type: "json" };
import reference from "../presets.json" with { type: "json" };

const CODE = "rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.875em]";

const PRESETS = reference.presets.filter((preset) => preset.overlays === undefined);

const EXPLANATIONS: Readonly<Record<string, string>> = {
  base: "base.json keeps the DOM and ES2025 libs, so browser code type-checks; JSX needs a preset that sets jsx.",
  library:
    "library.json drops the DOM lib: a headless package that touches document fails here, not in a server render.",
  next: "next.json preserves JSX for Next.js to compile, and adds incremental builds and the next plugin.",
  react: "react.json sets jsx to react-jsx, so components compile with no React import.",
};

const NODE_NOTE = {
  off: "Safari has not shipped explicit resource management, so it stays out until Node’s types bring it.",
  on: "Node’s types bring explicit resource management with them.",
};

/** The first sentence of a message; `tsc` follows some with advice. */
function firstSentence(message: string): string {
  return /^.*?\.(?=\s|$)/.exec(message)?.[0] ?? message;
}

function configOf(preset: string, node: boolean): string {
  return [
    "{",
    `  "extends": "@codefast/typescript-config/${preset}.json",`,
    ...(node ? ['  "compilerOptions": { "types": ["node"] },'] : []),
    '  "include": ["src"]',
    "}",
  ].join("\n");
}

/** The code with its keys and strings colored as the page's code blocks color them. */
function highlighted(code: string): ReadonlyArray<ReactNode> {
  return code.split(/("[^"\n]*")/).map((part, index, parts) =>
    index % 2 === 1 ? (
      <span
        className={
          parts[index + 1]?.startsWith(":") === true
            ? "text-[#005cc5] dark:text-[#79b8ff]"
            : "text-[#032f62] dark:text-[#9ecbff]"
        }
        key={index}
      >
        {part}
      </span>
    ) : (
      part
    ),
  );
}

function PresetChoice({
  onChange,
  value,
}: {
  readonly onChange: (preset: string) => void;
  readonly value: string;
}): JSX.Element {
  const name = useId();
  const labelId = useId();

  return (
    <div aria-labelledby={labelId} className="flex min-w-0 flex-col items-start gap-2" role="radiogroup">
      <span className="text-sm font-medium" id={labelId}>
        Preset
      </span>
      <div className="flex flex-wrap gap-1">
        {PRESETS.map((preset) => (
          <label
            className="hit-area relative flex min-h-9 cursor-pointer items-center rounded-md px-3 font-mono text-sm whitespace-nowrap text-muted-foreground hover:bg-muted/50 has-checked:bg-muted has-checked:text-foreground has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ring"
            key={preset.name}
          >
            <input
              checked={preset.name === value}
              className="sr-only"
              name={name}
              type="radio"
              value={preset.name}
              onChange={() => {
                onChange(preset.name);
              }}
            />
            {preset.name}
          </label>
        ))}
      </div>
    </div>
  );
}

function NodeSwitch({
  checked,
  onChange,
}: {
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
}): JSX.Element {
  return (
    <label className="hit-area flex cursor-pointer items-center gap-3 text-sm">
      <input
        aria-checked={checked}
        checked={checked}
        className="peer sr-only"
        role="switch"
        type="checkbox"
        onChange={() => {
          onChange(!checked);
        }}
      />
      <span
        aria-hidden
        className="relative h-5 w-9 flex-none rounded-full bg-input transition-colors peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring after:absolute after:start-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-background after:transition-transform peer-checked:after:translate-x-4 rtl:peer-checked:after:-translate-x-4"
      />
      <span>
        Runs on Node{" "}
        <span className="text-muted-foreground">
          — <code className={CODE}>types: [&quot;node&quot;]</code>
        </span>
      </span>
    </label>
  );
}

/**
 * What `tsc` reports for four lines of code under each preset, with and without Node's types, from the captured runs.
 */
export default function PresetPicker({
  CodeBlock,
}: {
  /** The site's own code block, with its copy button. */
  readonly CodeBlock: ComponentType<{ readonly children: ReactNode; readonly code: string; readonly label: string }>;
}): JSX.Element {
  const [preset, setPreset] = useState("library");
  const [node, setNode] = useState(false);
  const config = configOf(preset, node);
  const run = diagnostics.runs.find((candidate) => candidate.preset === preset && candidate.node === node);
  const explanation = EXPLANATIONS[preset] ?? PRESETS.find((candidate) => candidate.name === preset)?.description;

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-8 rounded-xl border border-border bg-card p-6 max-md:p-4">
        <div className="flex min-w-0 flex-col gap-6">
          <PresetChoice value={preset} onChange={setPreset} />
          <NodeSwitch checked={node} onChange={setNode} />
          <CodeBlock code={config} label="tsconfig.json">
            {highlighted(config)}
          </CodeBlock>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-medium">{diagnostics.file}</span>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {diagnostics.code.map((code, index) => {
              const reported = run?.lines[index] ?? [];

              return (
                <li className="flex flex-col gap-1 rounded-xl p-3 shadow-xs ring-1 ring-foreground/10" key={code}>
                  <code className="font-mono text-sm leading-6 wrap-anywhere">{code}</code>
                  {reported.length === 0 ? (
                    <span className="text-xs font-medium text-success">
                      <span aria-hidden>✓ </span>type-checks
                    </span>
                  ) : (
                    <span className="text-xs font-medium wrap-anywhere text-destructive">
                      <span aria-hidden>✗ </span>
                      {reported
                        .map((diagnostic) => `${diagnostic.code}: ${firstSentence(diagnostic.message)}`)
                        .join(" ")}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <output className="text-sm text-muted-foreground">
            {explanation} {node ? NODE_NOTE.on : NODE_NOTE.off}
          </output>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Captured by docs-capture: TypeScript {diagnostics.typescript} run on {diagnostics.file} under each preset of
        @codefast/typescript-config {packageJson.version}, each message cut to its first sentence
      </p>
    </div>
  );
}
