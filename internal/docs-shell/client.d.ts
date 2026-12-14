// Ambient types for the module the docs-shell Vite plugin serves; a site lists this file in its tsconfig `types`.
// The shell's API pages read the docs-api modules, which every site serves (empty without an outline), so their types
// come with the shell's.
/// <reference types="@internal/docs-api/client" />

declare module "virtual:docs-shell/packages" {
  /** Each published package's `package.json` facts and current release, keyed by its folder name. */
  export const packages: Readonly<
    Record<
      string,
      {
        readonly dependencies: ReadonlyArray<string>;
        readonly description: string;
        readonly exports: ReadonlyArray<string>;
        readonly license: string;
        readonly node: string;
        readonly palettes: ReadonlyArray<{
          readonly dark: { readonly primary: string; readonly primaryForeground: string; readonly ring: string };
          readonly id: string;
          readonly light: { readonly primary: string; readonly primaryForeground: string; readonly ring: string };
        }>;
        readonly peers: ReadonlyArray<{ readonly name: string; readonly optional: boolean; readonly range: string }>;
        readonly release: { readonly breaking: boolean; readonly date?: string | undefined };
        readonly version: string;
      }
    >
  >;
}
