// Ambient types for the modules the docs-content Vite plugin serves; a site lists this file in its tsconfig `types`.

declare module "virtual:docs-content/pages" {
  import type { DocsManifest, ModuleLoader, PageModule } from "@internal/docs-content/manifest";
  import type { ComponentType } from "react";

  export const pages: Readonly<Record<string, ModuleLoader<PageModule>>>;
  export const demos: Readonly<Record<string, ModuleLoader<{ default: ComponentType }>>>;
  export const manifest: DocsManifest;
}

declare module "virtual:docs-content/markdown" {
  export const markdown: Readonly<Record<string, string>>;
}
