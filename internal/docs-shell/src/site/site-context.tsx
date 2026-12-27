import type { ConsentRuntime } from "@codefast/tracking/client/consent-runtime";
import type { JSX, ReactNode } from "react";
import { createContext, use, useMemo } from "react";

import type { SiteConfig } from "#site/site-config";

/**
 * What every shell part reads about the site it renders in.
 *
 * @since 0.0.1
 */
export interface SiteContextValue {
  readonly config: SiteConfig;
  readonly consent: ConsentRuntime;
}

const SiteContext = createContext<SiteContextValue | undefined>(undefined);

/**
 * Props for {@link SiteProvider}.
 *
 * @since 0.0.1
 */
export interface SiteProviderProps extends SiteContextValue {
  readonly children: ReactNode;
}

/**
 * Provides the site's config and consent runtime to the shell.
 *
 * @remarks
 * The document renders again on every navigation. A new value then would make React update every `<Hydrate>` that is
 * still waiting, whether it reads the context or not, and drop its server HTML.
 *
 * @since 0.0.1
 */
export function SiteProvider({ children, config, consent }: SiteProviderProps): JSX.Element {
  const value = useMemo(() => ({ config, consent }), [config, consent]);

  return <SiteContext value={value}>{children}</SiteContext>;
}

/**
 * Reads the site the shell renders in.
 *
 * @since 0.0.1
 */
export function useSite(): SiteContextValue {
  const value = use(SiteContext);

  if (!value) {
    throw new Error("useSite must be used inside <SiteProvider>");
  }

  return value;
}
