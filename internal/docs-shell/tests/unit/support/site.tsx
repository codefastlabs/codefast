import type { ConsentDecision, ConsentRecord, ConsentStorage, InitialConsent } from "@codefast/tracking";
import type { ConsentRuntime } from "@codefast/tracking/client/consent-runtime";
import { createConsentRuntime } from "@codefast/tracking/client/consent-runtime";
import type { RenderResult } from "@testing-library/react";
import { render } from "@testing-library/react";
import type { JSX, ReactNode } from "react";

import { CONSENT_CONFIG } from "#privacy/preferences";
import type { SiteConfig } from "#site/site-config";
import { SiteProvider } from "#site/site-context";
import { atPath } from "#tests/unit/support/router";

/**
 * A consent storage held in memory that notifies its subscribers on every write, like the cookie storage does.
 */
export interface MemoryConsentStorage extends ConsentStorage {
  /** Replaces the record as another site or tab would, then notifies. */
  readonly writeExternally: (record: ConsentRecord | undefined) => void;
}

export function createMemoryConsentStorage(initial?: ConsentRecord): MemoryConsentStorage {
  let record = initial;
  const listeners = new Set<() => void>();
  const notify = (): void => {
    for (const listener of listeners) {
      listener();
    }
  };

  return {
    clear: () => {
      record = undefined;
      notify();
    },
    load: () => record,
    save: (next) => {
      record = next;
      notify();
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    writeExternally: (next) => {
      record = next;
      notify();
    },
  };
}

/**
 * A stored record for `decision` under the shared consent config, made now.
 */
export function consentRecord(decision: Partial<ConsentDecision>): ConsentRecord {
  return {
    decision: { ads: false, analytics: false, ...decision },
    policyVersion: CONSENT_CONFIG.policyVersion,
    timestamp: Date.now(),
  };
}

const OPT_IN_REGION: InitialConsent = {
  defaultConsent: { ads: false, analytics: false },
  mode: "opt-in",
  region: "eu",
};

export function createTestRuntime(
  storage: ConsentStorage,
  initialConsent: InitialConsent = OPT_IN_REGION,
): ConsentRuntime {
  return createConsentRuntime({
    config: CONSENT_CONFIG,
    hasGlobalPrivacyControlSignal: () => false,
    resolveInitialConsent: () => Promise.resolve(initialConsent),
    storage,
  });
}

const TEST_SITE: SiteConfig = {
  contentPath: "packages/ui/docs",
  githubFiles: [],
  id: "ui",
  ref: "main",
  tabs: [{ id: "overview", url: "/" }],
  version: "1.2.3",
};

export function TestSite({
  children,
  config = TEST_SITE,
  consent,
}: {
  readonly children: ReactNode;
  readonly config?: SiteConfig;
  readonly consent: ConsentRuntime;
}): JSX.Element {
  return (
    <SiteProvider config={config} consent={consent}>
      {children}
    </SiteProvider>
  );
}

/**
 * Resolves the runtime's region default, as the router does before the first render.
 */
export async function resolveRegion(runtime: ConsentRuntime): Promise<void> {
  runtime.ensureInitialConsentResolved();
  await vi.waitFor(() => {
    expect(runtime.initialConsentStore.getSnapshot().isResolved).toBe(true);
  });
}

/**
 * The ui site with an API tab, as the package-fact tags see it.
 */
export const UI_SITE: SiteConfig = {
  ...TEST_SITE,
  tabs: [
    { id: "overview", url: "/" },
    { id: "api", url: "/api" },
  ],
};

/**
 * Options for {@link renderInSite}.
 */
export interface RenderInSiteOptions {
  /** The address that is open; the home without one. */
  readonly at?: string | undefined;
  /** The site; the ui one with an API tab without one. */
  readonly config?: SiteConfig | undefined;
  /** What the visitor has decided; nothing without one. */
  readonly consent?: ConsentRuntime | undefined;
}

/**
 * Renders `children` inside a site with one of its addresses open, under the real router: it puts more on a link than
 * its address, such as the mark of the current page.
 */
export function renderInSite(
  children: ReactNode,
  { at = "/", config = UI_SITE, consent = createTestRuntime(createMemoryConsentStorage()) }: RenderInSiteOptions = {},
): RenderResult {
  return render(
    atPath(
      at,
      <TestSite config={config} consent={consent}>
        {children}
      </TestSite>,
    ),
  );
}
