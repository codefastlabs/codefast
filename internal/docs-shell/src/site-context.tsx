import type { ConsentRuntime } from "@codefast/tracking/client/consent-runtime";
import type { JSX, ReactNode } from "react";
import { createContext, use } from "react";

import type { SiteConfig } from "#site-config";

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
 * @since 0.0.1
 */
export function SiteProvider({ children, config, consent }: SiteProviderProps): JSX.Element {
  return <SiteContext value={{ config, consent }}>{children}</SiteContext>;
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
