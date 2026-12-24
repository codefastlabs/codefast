/**
 * Loaded with `--import` into the base side of an A/B run: every module the subject's working-tree `dist/` would
 * supply comes from the base build instead.
 */
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

import { REDIRECTED_KEY } from "#protocol";

/**
 * The argument prefix that carries the directories to swap, as `{ from, to }` JSON.
 *
 * @since 0.0.0
 */
export const REDIRECT_ARGUMENT_PREFIX = "--bench-redirect=";

/**
 * The two `dist/` directories an A/B swaps: every module under `from` is loaded from `to`.
 *
 * @since 0.0.0
 */
export interface Redirect {
  readonly from: string;
  readonly to: string;
}

const argument = process.argv.find((value) => value.startsWith(REDIRECT_ARGUMENT_PREFIX));

if (argument !== undefined) {
  const { from, to } = JSON.parse(argument.slice(REDIRECT_ARGUMENT_PREFIX.length)) as Redirect;
  const fromUrl = pathToFileURL(`${from}/`).href;
  const toUrl = pathToFileURL(`${to}/`).href;
  registerHooks({
    resolve(specifier, context, nextResolve) {
      const resolved = nextResolve(specifier, context);
      if (!resolved.url.startsWith(fromUrl)) {
        return resolved;
      }
      (globalThis as Record<symbol, unknown>)[REDIRECTED_KEY] = true;
      return { ...resolved, url: `${toUrl}${resolved.url.slice(fromUrl.length)}` };
    },
  });
}
