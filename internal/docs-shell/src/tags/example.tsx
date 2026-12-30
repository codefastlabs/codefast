import type { ExampleFile, InjectedTagProps, TagProps } from "@internal/docs-content/vocabulary";
import { CheckIcon, FileIcon, FolderIcon, XIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";
import { Children, use, useState } from "react";

import { useMessages } from "#messages/context";
import { BareCodeContext, CodeBlock, CodeBlockHeaderContext } from "#parts/code/code-block";
import { CodePre } from "#parts/code/code-pre";
import { CAPTION_CODE_CLASS } from "#parts/code/code-styles";
import { CodeTabs } from "#parts/code/code-tabs";
import { CommandLine } from "#parts/code/command-line";
import { ExternalLinkLabel } from "#parts/external-link-label";
import { SourceCaption } from "#parts/reference-parts";
import { GITHUB_REPOSITORY, githubBlobUrl } from "#site/github";
import { useSite } from "#site/site-context";
import { HeroContext } from "#tags/home-context";

type InjectedExampleProps = InjectedTagProps["Example"];

/**
 * Props for {@link Example}: what the page wrote, what the compiler injected, and the highlighted code as children, one
 * per file in the order of `files`.
 *
 * @since 0.0.1
 */
export interface ExampleProps extends TagProps<"Example">, InjectedExampleProps {
  readonly children?: ReactNode;
}

type Panel = "code" | "output";

const RULE = /^═+$/;

/**
 * One line of captured output as the console helper wrote it: banner titles and `▸` sections in bold, and the `✓`/`✗`
 * markers as icons a screen reader names as a check or cross mark.
 */
function OutputLine({ line, title }: { readonly line: string; readonly title: boolean }): ReactNode {
  const { example } = useMessages();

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
      <span className="sr-only">{passed ? example.check : example.cross}</span> {rest}
    </>
  );
}

function CapturedOutput({ output }: { readonly output: string }): JSX.Element {
  const { example } = useMessages();
  const lines = output.split("\n");

  return (
    <CodePre aria-label={example.outputScrolls}>
      <code>
        {lines.map((line, index) => (
          <span key={index} className="block min-h-6">
            <OutputLine line={line} title={RULE.test(lines[index - 1] ?? "") && RULE.test(lines[index + 1] ?? "")} />
          </span>
        ))}
      </code>
    </CodePre>
  );
}

/**
 * A folder of an example's file tree: its own files, then its subfolders, in the order the files came.
 */
interface FileTreeFolder {
  readonly files: Array<{ readonly index: number; readonly name: string }>;
  readonly folders: Map<string, FileTreeFolder>;
}

function buildFileTree(files: ReadonlyArray<ExampleFile>): FileTreeFolder {
  const root: FileTreeFolder = { files: [], folders: new Map() };

  for (const [index, file] of files.entries()) {
    const segments = file.path.split("/");
    const name = segments.pop() ?? file.path;
    let folder = root;

    for (const segment of segments) {
      let child = folder.folders.get(segment);

      if (child === undefined) {
        child = { files: [], folders: new Map() };
        folder.folders.set(segment, child);
      }

      folder = child;
    }

    folder.files.push({ index, name });
  }

  return root;
}

const TREE_ITEM_CLASS = "flex min-h-7 items-center gap-1.5 rounded-md px-2 py-1 font-mono text-xs";

function FileTreeList({
  folder,
  onSelect,
  selected,
}: {
  readonly folder: FileTreeFolder;
  readonly onSelect: (index: number) => void;
  readonly selected: number;
}): JSX.Element {
  return (
    <ul className="flex flex-col gap-px" role="list">
      {folder.files.map((file) => (
        <li key={file.name}>
          <button
            aria-current={file.index === selected ? "true" : undefined}
            className={`${TREE_ITEM_CLASS} w-full text-start text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-[current=true]:bg-muted aria-[current=true]:font-medium aria-[current=true]:text-foreground`}
            type="button"
            onClick={() => {
              onSelect(file.index);
            }}
          >
            <FileIcon aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">{file.name}</span>
          </button>
        </li>
      ))}
      {[...folder.folders].map(([name, child]) => (
        <li key={`${name}/`}>
          <span className={`${TREE_ITEM_CLASS} text-muted-foreground`}>
            <FolderIcon aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">{name}</span>
          </span>
          <div className="ms-3.5 border-s border-border ps-1">
            <FileTreeList folder={child} selected={selected} onSelect={onSelect} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * An example's files as a tree and the selected file's code: the tree in a column of its own when the block is at least
 * 48rem wide, above the code when it is narrower, as it is in a docs page's article column.
 */
function ExampleFiles({
  children,
  files,
  name,
  onSelect,
  selected,
}: {
  readonly children: ReactNode;
  readonly files: ReadonlyArray<ExampleFile>;
  readonly name: string;
  readonly onSelect: (index: number) => void;
  readonly selected: number;
}): JSX.Element {
  const { example } = useMessages();

  return (
    <div className="@container">
      <div className="grid @3xl:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <nav
          aria-label={example.files(name)}
          className="max-h-60 overflow-y-auto border-b border-border p-2 @3xl:max-h-[32rem] @3xl:border-e @3xl:border-b-0"
        >
          <FileTreeList folder={buildFileTree(files)} selected={selected} onSelect={onSelect} />
        </nav>
        <div className="min-w-0">{Children.toArray(children)[selected]}</div>
      </div>
    </div>
  );
}

/**
 * A runnable example: on its own page, the command that runs it, its code (or one region of its entry) beside the
 * output captured from it, and its walkthrough on GitHub when it has one; anywhere else, an excerpt of its entry's
 * code.
 *
 * @remarks
 * The code is the example's files, `main.ts` first, and the output its committed `output.txt`, which `pnpm check` keeps
 * in step with a fresh run; neither is written into the page. An example of one file shows it under a tab named after
 * it; one of several shows a file tree beside the selected file under a "Code" tab.
 *
 * @since 0.0.1
 */
export function Example({
  children,
  files,
  name,
  output,
  path,
  quoted,
  readme,
  region,
  run,
}: ExampleProps): JSX.Element {
  const { config } = useSite();
  const { code: codeWords, example, page } = useMessages();
  const inHero = use(HeroContext);
  const [panel, setPanel] = useState<Panel>("output");
  const [selected, setSelected] = useState(0);
  const file = files[selected] ?? files[0];
  const several = files.length > 1;
  // Paths are shown from the package folder, where the run command is typed.
  const [, packageFolder = "", fromPackage = path] = /^(packages\/[^/]+)\/(.+)$/.exec(path) ?? [];
  const shownPath = file?.path ?? "main.ts";
  // A region is one of the entry's, so no other file has it.
  const shownRegion = selected === 0 ? region : undefined;
  const number = /^(\d+)-/.exec(name)?.[1];

  // Away from its own page the example is a quote: its entry's code under the file name, with no run command or output.
  if (inHero || quoted === true) {
    return (
      <CodeBlockHeaderContext value={{ code: file?.code, label: shownPath }}>
        {several ? Children.toArray(children)[0] : children}
      </CodeBlockHeaderContext>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <CodeBlock code={run} copyLabel={example.copyCommand} label="shell">
        <CommandLine aria-label={example.runScrolls}>{run}</CommandLine>
      </CodeBlock>
      <SourceCaption>
        {example.runIn(
          <code className={CAPTION_CODE_CLASS}>{packageFolder}</code>,
          <a className="hit-area text-primary underline underline-offset-4" href={GITHUB_REPOSITORY}>
            {example.clone}
            <ExternalLinkLabel />
          </a>,
        )}
      </SourceCaption>
      <CodeTabs
        aria-label={example.title(number ?? name)}
        data-slot="example"
        tabs={[
          {
            content: (
              <CodeBlockHeaderContext value={{ name: shownPath }}>
                <BareCodeContext value>
                  {several ? (
                    <ExampleFiles files={files} name={name} selected={selected} onSelect={setSelected}>
                      {children}
                    </ExampleFiles>
                  ) : (
                    children
                  )}
                </BareCodeContext>
              </CodeBlockHeaderContext>
            ),
            copyLabel: codeWords.copy,
            label: several ? example.code : shownPath,
            text: file?.code ?? "",
            value: "code",
          },
          {
            content: <CapturedOutput output={output} />,
            copyLabel: example.copyOutput,
            label: example.output,
            text: output,
            value: "output",
          },
        ]}
        value={panel}
        onValueChange={setPanel}
      />
      {panel === "output" ? (
        <SourceCaption>{example.captured(<code className={CAPTION_CODE_CLASS}>{fromPackage}</code>)}</SourceCaption>
      ) : shownRegion === undefined ? null : (
        <SourceCaption>
          {example.excerpt(
            <a
              className="hit-area text-primary underline underline-offset-4"
              href={githubBlobUrl(config.ref, `${path}/${shownPath}`)}
            >
              {shownPath}
              <ExternalLinkLabel />
            </a>,
          )}
        </SourceCaption>
      )}
      {readme === undefined ? null : (
        <a
          className="flex flex-col items-start gap-1 rounded-xl bg-card p-3 shadow-xs ring-1 ring-foreground/10 hover:bg-muted/50"
          href={githubBlobUrl(config.ref, readme)}
        >
          <span className="text-xs font-medium text-muted-foreground">{page.onGithub}</span>
          <span className="text-sm font-medium">
            {example.walkthrough}
            <ExternalLinkLabel />
          </span>
          <span className="text-sm text-muted-foreground">{readme.replace(/^packages\/[^/]+\//, "")}</span>
        </a>
      )}
    </div>
  );
}
