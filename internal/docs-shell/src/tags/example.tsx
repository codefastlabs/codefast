import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import type { ExampleFile, InjectedTagProps, TagProps } from "@internal/docs-content/vocabulary";
import { CheckIcon, FileCodeIcon, FileIcon, FolderIcon, XIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";
import { Children, use, useState } from "react";

import { CAPTION_CODE_CLASS, CODE_FRAME_CLASS, CODE_HEAD_CLASS, CODE_PRE_CLASS } from "#code-styles";
import { ExternalLinkLabel } from "#components/external-link-label";
import { ScrollRegion } from "#components/scroll-region";
import { githubBlobUrl } from "#github";
import { HeroContext } from "#home-context";
import { useSite } from "#site-context";
import { BareCodeContext, CodeBlock, CodeBlockHeaderContext } from "#tags/code-block";
import { CopyButton } from "#tags/copy-button";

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
      <span className="sr-only">{passed ? "check mark" : "cross mark"}</span> {rest}
    </>
  );
}

function CapturedOutput({ output }: { readonly output: string }): JSX.Element {
  const lines = output.split("\n");

  return (
    <ScrollRegion as="pre" aria-label="Captured output, scrollable" className={CODE_PRE_CLASS}>
      <code>
        {lines.map((line, index) => (
          <span key={index} className="block min-h-6">
            <OutputLine line={line} title={RULE.test(lines[index - 1] ?? "") && RULE.test(lines[index + 1] ?? "")} />
          </span>
        ))}
      </code>
    </ScrollRegion>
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

const TREE_ITEM_CLASS = "flex min-h-7 items-center gap-1.5 rounded-md px-2 py-1 font-mono text-xs max-md:min-h-11";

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
    <ul className="flex flex-col gap-px">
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
          <span className={`${TREE_ITEM_CLASS} text-muted-foreground max-md:min-h-9`}>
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
  return (
    <div className="@container">
      <div className="grid @3xl:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <nav
          aria-label={`Files of example ${name}`}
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
 * output captured from it, where both come from, and its walkthrough on GitHub when it has one; anywhere else, an
 * excerpt of its entry's code and where it comes from.
 *
 * @remarks
 * The code is the example's files, `main.ts` first, and the output its committed `output.txt`, which `pnpm check` keeps
 * in step with a fresh run; neither is written into the page. An example of one file shows it under a tab named after
 * it; one of several shows a file tree beside the selected file under a "Code" tab.
 *
 * @since 0.0.1
 */
export function Example({ children, files, name, output, path, quoted, readme, region }: ExampleProps): JSX.Element {
  const { config } = useSite();
  const inHero = use(HeroContext);
  const [panel, setPanel] = useState<Panel>("output");
  const [selected, setSelected] = useState(0);
  const [status, setStatus] = useState("");
  const file = files[selected] ?? files[0];
  const several = files.length > 1;
  // Paths are shown from the package folder, where the run command is typed.
  const fromPackage = path.replace(/^packages\/[^/]+\//, "");
  const run = `npx tsx ${fromPackage}/main.ts`;
  const shownPath = file?.path ?? "main.ts";
  const regionName = region === undefined || selected !== 0 ? "" : `, region ${region}`;
  const number = /^(\d+)-/.exec(name)?.[1];
  const caption = (
    <span>
      From <code className={CAPTION_CODE_CLASS}>{`${fromPackage}/${file?.path ?? "main.ts"}`}</code>
      {region === undefined || selected !== 0 ? null : (
        <>
          {" "}
          · region <code className={CAPTION_CODE_CLASS}>{region}</code>
        </>
      )}
    </span>
  );

  // Away from its own page the example is a quote: its entry's code under the file name, with no run command or output.
  if (inHero || quoted === true) {
    return (
      <div className="not-prose flex flex-col gap-2">
        <figure className={CODE_FRAME_CLASS} data-slot="example">
          <figcaption className={`${CODE_HEAD_CLASS} ps-4`}>
            <span className="font-mono">{files[0]?.path ?? "main.ts"}</span>
            <CopyButton text={files[0]?.code ?? ""} onStatus={setStatus} />
          </figcaption>
          <CodeBlockHeaderContext
            value={{
              name: inHero
                ? (files[0]?.path ?? "main.ts")
                : `${fromPackage}/${files[0]?.path ?? "main.ts"}${region === undefined ? "" : `, region ${region}`}`,
            }}
          >
            <BareCodeContext value>{several ? Children.toArray(children)[0] : children}</BareCodeContext>
          </CodeBlockHeaderContext>
          <output aria-live="polite" className="sr-only">
            {status}
          </output>
        </figure>
        {inHero ? (
          <p className="text-xs text-muted-foreground">{caption}</p>
        ) : (
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <FileCodeIcon aria-hidden className="mt-0.5 size-3 shrink-0" />
            {caption}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="not-prose flex flex-col gap-5">
      <CodeBlock className="my-0" code={run} copyLabel="Copy command" label="shell">
        <ScrollRegion as="pre" aria-label="Run command, scrollable" className={CODE_PRE_CLASS}>
          <code>{run}</code>
        </ScrollRegion>
      </CodeBlock>
      <figure className={CODE_FRAME_CLASS} data-slot="example">
        <Tabs
          value={panel}
          onValueChange={(value) => {
            setPanel(value === "code" ? "code" : "output");
          }}
        >
          <div className={`${CODE_HEAD_CLASS} ps-1`}>
            <TabsList aria-label={`Example ${number ?? name}`} variant="line">
              <TabsTrigger value="code">{several ? "Code" : (file?.path ?? "main.ts")}</TabsTrigger>
              <TabsTrigger value="output">Output</TabsTrigger>
            </TabsList>
            <CopyButton
              label={panel === "code" ? "Copy code" : "Copy output"}
              text={panel === "code" ? (file?.code ?? "") : output}
              onStatus={setStatus}
            />
          </div>
          <TabsContent value="code">
            <CodeBlockHeaderContext value={{ name: `${shownPath}${regionName}` }}>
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
          caption
        ) : (
          <span>
            Captured from <code className={CAPTION_CODE_CLASS}>{fromPackage}</code> · exit 0
          </span>
        )}
      </p>
      {readme === undefined ? null : (
        <a
          className="flex flex-col items-start gap-1 rounded-xl bg-card p-3 shadow-xs ring-1 ring-foreground/10 hover:bg-muted/50"
          href={githubBlobUrl(config.ref, readme)}
        >
          <span className="text-xs font-medium text-muted-foreground">On GitHub</span>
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
