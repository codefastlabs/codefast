import type { JSX } from "react";
import type { PresetEntry } from "virtual:docs-shell/presets";

import { CAPTION_CODE_CLASS, CODE_PRE_CLASS, INLINE_CODE_CLASS } from "#code-styles";
import { DocsFrame } from "#components/docs-frame";
import { Pager } from "#components/docs-pager";
import { REFERENCE_H2_CLASS, SourceCaption, SourceFileRow } from "#components/reference-parts";
import { ScrollRegion } from "#components/scroll-region";
import { CELL_CODE_CLASS, MobileLabel, StackedTable } from "#components/stacked-table";
import { githubEditUrl } from "#github";
import type { ListedPreset } from "#preset-loader";
import { formatOptionValue, presetFiles, presetList } from "#preset-loader";
import { useSite } from "#site-context";
import { CodeBlock } from "#tags/code-block";

const USE_IT = { depth: 2 as const, id: "use-it", title: "Use it" };
const LAYER_IT = { depth: 2 as const, id: "layer-it-over", title: "Layer it over" };
const OWN_OPTIONS = { depth: 2 as const, id: "own-options", title: "Its own options" };
const RESOLVED = { depth: 2 as const, id: "resolved", title: "Resolved options" };
const BUILD_OVERLAY = { depth: 2 as const, id: "build-overlay", title: "With the build overlay" };

function json(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

function buildConfig(overlaySpecifier: string): string {
  return json({
    extends: ["./tsconfig.json", overlaySpecifier],
    compilerOptions: { rootDir: "./src", outDir: "./dist" },
  });
}

function InlineCode({ children }: { readonly children: string }): JSX.Element {
  return <code className={INLINE_CODE_CLASS}>{children}</code>;
}

function ConfigBlock({ code, file }: { readonly code: string; readonly file: string }): JSX.Element {
  return (
    <CodeBlock code={code} label={file}>
      <ScrollRegion as="pre" aria-label={`${file}, scrollable code`} className={CODE_PRE_CLASS}>
        <code>{code}</code>
      </ScrollRegion>
    </CodeBlock>
  );
}

function OwnOptions({ preset }: { readonly preset: PresetEntry }): JSX.Element {
  const label = `Options ${preset.file} sets`;

  return (
    <>
      <h2 className={REFERENCE_H2_CLASS} id={OWN_OPTIONS.id}>
        {OWN_OPTIONS.title}
      </h2>
      <p className="leading-7">
        What <InlineCode>{preset.file}</InlineCode> sets itself
        {preset.extends === undefined ? ". It extends nothing." : ", over what it extends."}
      </p>
      <StackedTable label={label}>
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr>
            <th scope="col">Option</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody>
          {preset.own.map((option) => (
            <tr key={option.name}>
              <td>
                <code className={CELL_CODE_CLASS}>{option.name}</code>
              </td>
              <td>
                <MobileLabel>Value</MobileLabel>
                <code className={CELL_CODE_CLASS}>{formatOptionValue(option.value)}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </StackedTable>
    </>
  );
}

function ResolvedOptions({ preset }: { readonly preset: PresetEntry }): JSX.Element {
  return (
    <>
      <h2 className={REFERENCE_H2_CLASS} id={RESOLVED.id}>
        {RESOLVED.title}
      </h2>
      <p className="leading-7">
        Every option a project gets from this preset, following <InlineCode>extends</InlineCode>. The nearest file wins.
      </p>
      <StackedTable label="Resolved options">
        <caption className="sr-only">Resolved options</caption>
        <thead>
          <tr>
            <th scope="col">Option</th>
            <th scope="col">Value</th>
            <th scope="col">Set in</th>
          </tr>
        </thead>
        <tbody>
          {preset.resolved.map((option) => (
            <tr key={option.name}>
              <td>
                <code className={CELL_CODE_CLASS}>{option.name}</code>
              </td>
              <td>
                <MobileLabel>Value</MobileLabel>
                <code className={CELL_CODE_CLASS}>{formatOptionValue(option.value)}</code>
              </td>
              <td>
                <MobileLabel>Set in</MobileLabel>
                <code className={CELL_CODE_CLASS}>{option.setIn}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </StackedTable>
      <SourceCaption>Captured from the preset JSON by docs-capture</SourceCaption>
    </>
  );
}

function BuildOverlay({
  overlay,
  packageName,
  preset,
}: {
  readonly overlay: PresetEntry;
  readonly packageName: string;
  readonly preset: PresetEntry;
}): JSX.Element {
  const before = `In ${preset.file}`;
  const after = `With ${overlay.file}`;
  const resolved = new Map(preset.resolved.map((option) => [option.name, option.value]));

  return (
    <>
      <h2 className={REFERENCE_H2_CLASS} id={BUILD_OVERLAY.id}>
        {BUILD_OVERLAY.title}
      </h2>
      <p className="leading-7">
        <InlineCode>{overlay.file}</InlineCode> is an overlay, not a preset: it extends nothing and carries only the
        emit options. List it after your development config in a separate <InlineCode>tsconfig.build.json</InlineCode>.
      </p>
      <ConfigBlock code={buildConfig(`${packageName}/${overlay.file}`)} file="tsconfig.build.json" />
      <StackedTable label="What the overlay changes">
        <caption className="sr-only">What the overlay changes</caption>
        <thead>
          <tr>
            <th scope="col">Option</th>
            <th scope="col">{before}</th>
            <th scope="col">{after}</th>
          </tr>
        </thead>
        <tbody>
          {overlay.own.map((option) => (
            <tr key={option.name}>
              <td>
                <code className={CELL_CODE_CLASS}>{option.name}</code>
              </td>
              <td>
                <MobileLabel>{before}</MobileLabel>
                {resolved.has(option.name) ? (
                  <code className={CELL_CODE_CLASS}>{formatOptionValue(resolved.get(option.name))}</code>
                ) : (
                  <span className="text-muted-foreground">not set</span>
                )}
              </td>
              <td>
                <MobileLabel>{after}</MobileLabel>
                <code className={CELL_CODE_CLASS}>{formatOptionValue(option.value)}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </StackedTable>
      <SourceCaption>Captured from the preset JSON by docs-capture</SourceCaption>
    </>
  );
}

function PageSource({ files }: { readonly files: ReadonlyArray<string> }): JSX.Element {
  return (
    <SourceCaption>
      Captured from the preset JSON by docs-capture:{" "}
      {files.map((file, index) => (
        <span key={file}>
          {index === 0 ? null : index === files.length - 1 ? " and " : ", "}
          <code className={CAPTION_CODE_CLASS}>{file}</code>
        </span>
      ))}
    </SourceCaption>
  );
}

function PresetBody({
  overlay,
  packageName,
  preset,
}: {
  readonly overlay: ListedPreset | undefined;
  readonly packageName: string;
  readonly preset: ListedPreset;
}): JSX.Element {
  if (preset.overlays !== undefined) {
    return (
      <>
        <PageSource files={[preset.file]} />
        <h2 className={REFERENCE_H2_CLASS} id={LAYER_IT.id}>
          {LAYER_IT.title}
        </h2>
        <p className="leading-7">
          An overlay, not a preset: it carries only the emit options. List it after your development config, which
          extends a preset such as <InlineCode>{preset.overlays}</InlineCode>, in a separate{" "}
          <InlineCode>tsconfig.build.json</InlineCode>.
        </p>
        <ConfigBlock code={buildConfig(`${packageName}/${preset.file}`)} file="tsconfig.build.json" />
        <OwnOptions preset={preset} />
      </>
    );
  }

  return (
    <>
      <PageSource files={[...presetFiles(preset), ...(overlay === undefined ? [] : [overlay.file])]} />
      <h2 className={REFERENCE_H2_CLASS} id={USE_IT.id}>
        {USE_IT.title}
      </h2>
      <ConfigBlock code={json({ extends: `${packageName}/${preset.file}` })} file="tsconfig.json" />
      <OwnOptions preset={preset} />
      {preset.extends === undefined ? null : <ResolvedOptions preset={preset} />}
      {overlay === undefined ? null : <BuildOverlay overlay={overlay} packageName={packageName} preset={preset} />}
    </>
  );
}

/**
 * A preset's page: how a project extends it, the options it sets, every option it resolves to with the file that sets
 * each, and what the build overlay changes; an overlay's page shows how to layer it and its own options.
 *
 * @remarks
 * The page has no Markdown twin, so it carries no "Copy page" actions.
 *
 * @since 0.0.1
 */
export function PresetPage({ name }: { readonly name: string }): JSX.Element | null {
  const { config } = useSite();
  const list = presetList();
  const index = list.findIndex((candidate) => candidate.name === name);
  const preset = list[index];

  if (preset === undefined) {
    return null;
  }

  const overlay = list.find((candidate) => candidate.overlays !== undefined);
  const neighbour = (offset: number) => {
    const entry = list[index + offset];

    return entry === undefined ? undefined : { label: entry.name, url: entry.url };
  };
  const isOverlay = preset.overlays !== undefined;
  const toc = isOverlay
    ? [LAYER_IT, OWN_OPTIONS]
    : [
        USE_IT,
        OWN_OPTIONS,
        ...(preset.extends === undefined ? [] : [RESOLVED]),
        ...(overlay === undefined ? [] : [BUILD_OVERLAY]),
      ];

  return (
    <DocsFrame
      crumbs={{ section: isOverlay ? ["Presets", "Overlays"] : ["Presets"], title: preset.name }}
      editUrl={githubEditUrl(preset.source)}
      section="Presets"
      toc={toc}
    >
      <header className="flex flex-col gap-3">
        <p className="text-xs font-medium text-muted-foreground" data-pagefind-ignore="">
          {isOverlay ? "Overlay" : "Preset"}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">{preset.name}</h1>
        <p className="text-lg text-pretty text-muted-foreground">{preset.description}</p>
      </header>
      <SourceFileRow source={preset.source} />
      <PresetBody overlay={overlay} packageName={`@codefast/${config.id}`} preset={preset} />
      <div data-pagefind-ignore="">
        <Pager next={neighbour(1)} previous={neighbour(-1)} />
      </div>
    </DocsFrame>
  );
}
