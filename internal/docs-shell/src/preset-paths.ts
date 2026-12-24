/**
 * The URL path of the presets index; each preset's page sits under it.
 *
 * @since 0.0.1
 */
export const PRESETS_PATH = "/presets";

/**
 * What a home calls the preset reference it links.
 *
 * @since 0.0.1
 */
export const PRESET_REFERENCE_TITLE = "Preset reference";

/**
 * The URL path of a preset's page.
 *
 * @since 0.0.1
 */
export function presetUrl(name: string): string {
  return `${PRESETS_PATH}/${name}`;
}
