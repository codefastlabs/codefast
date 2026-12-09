// Ambient types for the modules the docs-api Vite plugin serves; a site lists this file in its tsconfig `types`.

declare module "virtual:docs-api/index" {
  import type { ApiIndex, ApiPage } from "@internal/docs-api/model";

  /** The API overview, or `null` on a site without an API reference. */
  export const apiIndex: ApiIndex | null;
  export const apiPages: Readonly<Record<string, () => Promise<{ default: ApiPage }>>>;
}
