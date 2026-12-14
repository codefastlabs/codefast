// Ambient types for the modules the docs-content Vite plugin serves; a site lists this file in its tsconfig `types`.

declare module "virtual:docs-content/pages" {
  import type { DemoModule, DocsManifest, ModuleLoader, PageModule } from "@internal/docs-content/manifest";

  export const pages: Readonly<Record<string, ModuleLoader<PageModule>>>;
  export const demos: Readonly<Record<string, ModuleLoader<DemoModule>>>;
  export const manifest: DocsManifest;
}

declare module "virtual:docs-content/markdown" {
  export const markdown: Readonly<Record<string, string>>;
}
