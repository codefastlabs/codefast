// Ambient types for the module the docs-shell Vite plugin serves; a site lists this file in its tsconfig `types`.

declare module "virtual:docs-shell/packages" {
  /** Each published package's `package.json` description and version, keyed by its folder name. */
  export const packages: Readonly<Record<string, { readonly description: string; readonly version: string }>>;
}
