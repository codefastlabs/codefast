/**
 * The URL path of the commands index; each command's page sits under it.
 */
export const COMMANDS_PATH = "/commands";

/**
 * The URL path segment a command's page sits at: its name with each `:` as a hyphen, so no relative link reads as a
 * scheme.
 */
export function commandSlug(name: string): string {
  return name.replaceAll(":", "-");
}

/**
 * The URL path of a command's page.
 */
export function commandUrl(name: string): string {
  return `${COMMANDS_PATH}/${commandSlug(name)}`;
}
