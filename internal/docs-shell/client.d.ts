// Ambient types for the modules the docs-shell Vite plugins serve, and for the variables the shell reads from the build's
// environment; a site lists this file in its tsconfig `types`. The shell's pages also read the modules of docs-content and
// docs-api, which every site serves, so those types come with it. No shape of a module is declared here: each comes from
// the package that writes the data.
/// <reference types="@internal/docs-content/client" />
/// <reference types="@internal/docs-api/client" />

interface ImportMetaEnv {
  /** GA4 Measurement ID (`G-XXXXXXXXXX`); without it gtag.js never loads. */
  readonly VITE_GA4_MEASUREMENT_ID?: string;
  /** The git ref GitHub links point at: the commit a deploy is built from. Defaults to `main`. */
  readonly VITE_RELEASE_REF?: string;
}

declare module "virtual:docs-shell/packages" {
  import type { PackageMetadata } from "#site/package-ids";

  /** Each published package's `package.json` facts and current release, keyed by its folder name. */
  export const packages: Readonly<Record<string, PackageMetadata>>;
}

declare module "virtual:docs-shell/languages" {
  import type { ShippedLanguages } from "#messages/languages";

  /** The languages each docs site ships beyond English, by the site's id. */
  export const languages: ShippedLanguages;
}

declare module "virtual:docs-shell/commands" {
  import type { CommandCapture, CommandReference } from "@internal/docs-capture/model";

  /** The site's command reference, or `null` on a site whose package has none. */
  export const commandReference: CommandReference | null;
  /** Every captured run, by file name without `.json`. */
  export const captures: Readonly<Record<string, CommandCapture>>;
}

declare module "virtual:docs-shell/presets" {
  import type { PresetReference } from "@internal/docs-capture/model";

  /** The site's preset reference, or `null` on a site whose package has none. */
  export const presetReference: PresetReference | null;
}
