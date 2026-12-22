/**
 * The URL path of the presets index; each preset's page sits under it.
 */
export const PRESETS_PATH = "/presets";

/**
 * What a home calls the preset reference it links.
 */
export const PRESET_REFERENCE_TITLE = "Preset reference";

/**
 * The URL path of a preset's page.
 */
export function presetUrl(name: string): string {
  return `${PRESETS_PATH}/${name}`;
}
