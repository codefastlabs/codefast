/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** GA4 Measurement ID (`G-XXXXXXXXXX`); without it gtag.js never loads. */
  readonly VITE_GA4_MEASUREMENT_ID?: string;
  /** The git ref GitHub links point at: the release tag a deploy was built from. Defaults to `main`. */
  readonly VITE_RELEASE_REF?: string;
}
