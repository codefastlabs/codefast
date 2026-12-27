import type { PresetEntry } from "@internal/docs-capture/model";
import { notFound } from "@tanstack/react-router";
import { presetReference } from "virtual:docs-shell/presets";

import { PRESETS_PATH, presetUrl } from "#data/preset-paths";
import { isInSection } from "#site/site-config";

/**
 * A preset with the URL of its page.
 *
 * @since 0.0.1
 */
export interface ListedPreset extends PresetEntry {
  readonly url: string;
}

/**
 * Every preset in reference order, the build overlays last, for the index, the nav and the pager.
 *
 * @since 0.0.1
 */
export function presetList(): ReadonlyArray<ListedPreset> {
  return (presetReference?.presets ?? []).map((preset) => ({ ...preset, url: presetUrl(preset.name) }));
}

/**
 * The files a preset's options come from: its own, then each one it extends.
 *
 * @since 0.0.1
 */
export function presetFiles(preset: PresetEntry): ReadonlyArray<string> {
  const parent = presetReference?.presets.find((candidate) => candidate.file === preset.extends);

  return [preset.file, ...(parent === undefined ? [] : presetFiles(parent))];
}

/**
 * An option's value as the preset JSON spells it, on one line.
 *
 * @since 0.0.1
 */
export function formatOptionValue(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((item: unknown) => formatOptionValue(item)).join(", ")}]`;
  }

  if (typeof value === "object" && value !== null) {
    const entries = Object.entries(value).map(([key, item]) => `${JSON.stringify(key)}: ${formatOptionValue(item)}`);

    return entries.length === 0 ? "{}" : `{ ${entries.join(", ")} }`;
  }

  return JSON.stringify(value);
}

/**
 * What a preset page route's loader returns: serializable, so it dehydrates into the prerendered HTML.
 *
 * @since 0.0.1
 */
export interface PresetPageData {
  readonly description: string;
  readonly name: string;
}

/**
 * A preset page route's loader body: the preset, or the 404.
 *
 * @since 0.0.1
 */
export function loadPresetPage(name: string): PresetPageData {
  const preset = presetReference?.presets.find((candidate) => candidate.name === name);

  if (preset === undefined) {
    throw notFound();
  }

  return { description: preset.description, name: preset.name };
}

/**
 * The presets index route's loader body: the 404 on a site without a preset reference.
 *
 * @since 0.0.1
 */
export function loadPresetsIndex(): { readonly description: string } {
  if (presetReference === null) {
    throw notFound();
  }

  return { description: "Every tsconfig preset, with the options it sets and every option a project gets from it." };
}

/**
 * Whether `pathname` is the presets index or a preset's page.
 *
 * @since 0.0.1
 */
export function isPresetPath(pathname: string): boolean {
  return presetReference !== null && isInSection(PRESETS_PATH, pathname);
}
