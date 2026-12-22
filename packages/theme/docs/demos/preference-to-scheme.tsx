import type { Appearance, AppearanceState, ColorScheme } from "@codefast/theme";
import { appearances, useAppearance } from "@codefast/theme";
import { AppearanceContext } from "@codefast/theme/appearance-context";
import type { JSX, ReactNode } from "react";
import { useState } from "react";

import packageJson from "../../package.json" with { type: "json" };
import { ChoiceGroup } from "./choice-group";
import { SamplePage } from "./sample-page";
import { createSampleStore } from "./sample-store";

type Save = "fails" | "succeeds";

interface Reverted {
  readonly attempted: Appearance;
  readonly committed: Appearance;
}

const SYSTEMS: ReadonlyArray<ColorScheme> = ["light", "dark"];
const SAVES: ReadonlyArray<Save> = ["succeeds", "fails"];
const SAVE_LABELS: Readonly<Record<Save, string>> = { fails: "Fails", succeeds: "Succeeds" };

function statusOf({ appearance, isPending }: AppearanceState, reverted: Reverted | undefined): string {
  if (isPending) {
    return `isPending is true: the page already shows ${appearance} while the save is in flight.`;
  }

  if (reverted !== undefined) {
    return `The save rejected, so the UI reverted to ${reverted.committed}, and onPersistError received ${reverted.attempted}.`;
  }

  return appearance === "automatic"
    ? "automatic follows the OS, and resolves again when the OS switches."
    : `${appearance} is fixed: the OS setting no longer matters.`;
}

function Listing({ children, title }: { readonly children: ReactNode; readonly title: string }): JSX.Element {
  return (
    <figure className="m-0 overflow-hidden rounded-xl border border-border bg-muted/50">
      <figcaption className="border-b border-border px-3 py-2 font-mono text-xs text-muted-foreground">
        {title}
      </figcaption>
      <pre className="m-0 p-4 font-mono text-sm leading-6 wrap-anywhere whitespace-pre-wrap">
        <code>{children}</code>
      </pre>
    </figure>
  );
}

function Value({ children }: { readonly children: string }): JSX.Element {
  return <span className="font-medium text-primary">{children}</span>;
}

function Panel({
  onPick,
  onSave,
  onSystem,
  reverted,
  save,
  system,
}: {
  readonly onPick: () => void;
  readonly onSave: (save: Save) => void;
  readonly onSystem: (system: ColorScheme) => void;
  readonly reverted: Reverted | undefined;
  readonly save: Save;
  readonly system: ColorScheme;
}): JSX.Element {
  const state = useAppearance();
  const { appearance, colorScheme, isPending, setAppearance } = state;

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] gap-8 rounded-xl border border-border bg-card p-6 max-md:p-4">
      <div className="flex min-w-0 flex-col gap-6">
        <ChoiceGroup
          hint="setAppearance(…)"
          label="Appearance"
          options={appearances}
          value={appearance}
          onChange={(value) => {
            onPick();
            void setAppearance(value);
          }}
        />
        <ChoiceGroup
          hint="prefers-color-scheme"
          label="OS setting"
          options={SYSTEMS}
          value={system}
          onChange={onSystem}
        />
        <ChoiceGroup
          hint="persistAppearance"
          label="Save"
          labels={SAVE_LABELS}
          options={SAVES}
          value={save}
          onChange={onSave}
        />
        <output className="text-sm text-muted-foreground">{statusOf(state, reverted)}</output>
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <SamplePage colorScheme={colorScheme} label={`A sample page in the ${colorScheme} color scheme`} />
        <Listing title="<html> after the change">
          {"<html\n  class="}
          <Value>{`"${colorScheme}"`}</Value>
          {"\n  style="}
          <Value>{`"color-scheme: ${colorScheme}"`}</Value>
          {"\n  data-appearance="}
          <Value>{`"${appearance}"`}</Value>
          {"\n>"}
        </Listing>
        <Listing title="useAppearance()">
          {"{\n  appearance: "}
          <Value>{`"${appearance}"`}</Value>
          {",\n  colorScheme: "}
          <Value>{`"${colorScheme}"`}</Value>
          {",\n  isPending: "}
          <Value>{String(isPending)}</Value>
          {",\n}"}
        </Listing>
      </div>
    </div>
  );
}

/**
 * The preference in, the color scheme out: `useAppearance` read live over a sample store, with the OS setting and the
 * outcome of the save as controls.
 */
export default function PreferenceToScheme(): JSX.Element {
  const [save, setSave] = useState<Save>("succeeds");
  const [system, setSystem] = useState<ColorScheme>("dark");
  const [reverted, setReverted] = useState<Reverted>();
  const [store] = useState(() =>
    createSampleStore({
      onPersistError: (attempted, committed) => {
        setReverted({ attempted, committed });
      },
      system: "dark",
    }),
  );

  return (
    <div className="flex flex-col gap-2">
      <AppearanceContext value={store}>
        <Panel
          reverted={reverted}
          save={save}
          system={system}
          onPick={() => {
            setReverted(undefined);
          }}
          onSave={(next) => {
            setSave(next);
            store.setSaveFails(next === "fails");
          }}
          onSystem={(next) => {
            setSystem(next);
            store.setSystem(next);
          }}
        />
      </AppearanceContext>
      <p className="text-xs text-muted-foreground">
        Runs useAppearance from @codefast/theme {packageJson.version} in the browser, over a sample store that leaves
        this page’s own appearance alone.
      </p>
    </div>
  );
}
