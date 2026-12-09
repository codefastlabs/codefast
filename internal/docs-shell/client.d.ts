// Ambient types for the module the docs-shell Vite plugin serves; a site lists this file in its tsconfig `types`.
// The shell's API pages read the docs-api modules, which every site serves (empty without an outline), so their types
// come with the shell's.
/// <reference types="@internal/docs-api/client" />

declare module "virtual:docs-shell/packages" {
  /** Each published package's `package.json` description and version, keyed by its folder name. */
  export const packages: Readonly<Record<string, { readonly description: string; readonly version: string }>>;
}
