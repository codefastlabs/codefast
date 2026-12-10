import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ConsentConfig } from "#core/consent-config";
import {
  buildGtagConsentBootstrapScript,
  clearGoogleAnalyticsCookies,
  createGoogleAnalyticsDestination,
  ensureGtag,
  loadGtagScript,
  updateGoogleConsent,
} from "#destinations/google-analytics";

/** The queue gtag writes to under a custom name, read off `window` by that name. */
function dataLayerNamed(name: string): Array<ArrayLike<unknown>> {
  const layer: unknown = Reflect.get(window, name);
  if (!Array.isArray(layer)) {
    throw new TypeError(`window carries no data layer named ${name}`);
  }
  return layer;
}

type GtagFunction = (...args: Array<unknown>) => void;

const BOOTSTRAP_CONFIG: ConsentConfig = { policyVersion: "1", requestedCategories: ["analytics"], storageKey: "k" };

describe("createGoogleAnalyticsDestination", () => {
  let gtag: ReturnType<typeof vi.fn<GtagFunction>>;

  beforeEach(() => {
    gtag = vi.fn<GtagFunction>();
    window.gtag = gtag;
  });

  afterEach(() => {
    delete window.gtag;
  });

  it("forwards the event name and allowed-type properties to gtag('event', ...)", () => {
    const destination = createGoogleAnalyticsDestination();

    void destination.send(
      {
        anonymousId: "anon-1",
        eventId: "e1",
        name: "button_clicked",
        properties: { count: 3, id: "cta", primary: true },
        timestamp: 0,
        type: "track",
      },
      undefined,
    );

    expect(gtag).toHaveBeenCalledWith("event", "button_clicked", { count: 3, id: "cta", primary: true });
  });

  it("stringifies properties gtag.js can't accept (nested objects/arrays)", () => {
    const destination = createGoogleAnalyticsDestination();

    void destination.send(
      {
        anonymousId: "anon-1",
        eventId: "e2",
        name: "order_completed",
        properties: { items: ["a", "b"] },
        timestamp: 0,
        type: "track",
      },
      undefined,
    );

    expect(gtag).toHaveBeenCalledWith("event", "order_completed", { items: '["a","b"]' });
  });

  it("drops undefined and null properties instead of forwarding them", () => {
    const destination = createGoogleAnalyticsDestination();

    void destination.send(
      {
        anonymousId: "anon-1",
        eventId: "e3",
        name: "page_viewed",
        properties: { referrer: undefined, url: null },
        timestamp: 0,
        type: "track",
      },
      undefined,
    );

    expect(gtag).toHaveBeenCalledWith("event", "page_viewed", {});
  });

  it("warns and drops event names GA4 would reject instead of sending them to nowhere", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const destination = createGoogleAnalyticsDestination();

    void destination.send(
      {
        anonymousId: "anon-1",
        eventId: "e8",
        name: "invalid-name",
        properties: {},
        timestamp: 0,
        type: "track",
      },
      undefined,
    );

    expect(gtag).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it("uses the given destination name", () => {
    expect(createGoogleAnalyticsDestination({ name: "ga4" }).name).toBe("ga4");
  });

  it("defaults the destination name to google-analytics", () => {
    expect(createGoogleAnalyticsDestination().name).toBe("google-analytics");
  });

  it("does nothing when window.gtag is not available", () => {
    delete window.gtag;

    const destination = createGoogleAnalyticsDestination();

    expect(() => {
      void destination.send(
        {
          anonymousId: "anon-1",
          eventId: "e9",
          name: "button_clicked",
          properties: {},
          timestamp: 0,
          type: "track",
        },
        undefined,
      );
    }).not.toThrow();

    expect(gtag).not.toHaveBeenCalled();
  });
});

describe("updateGoogleConsent", () => {
  let gtag: ReturnType<typeof vi.fn<GtagFunction>>;

  beforeEach(() => {
    gtag = vi.fn<GtagFunction>();
    window.gtag = gtag;
  });

  afterEach(() => {
    delete window.gtag;
    delete window.dataLayer;
  });

  it("pushes the per-category decision as a consent update", () => {
    updateGoogleConsent({ ads: false, analytics: true });

    expect(gtag).toHaveBeenCalledWith("consent", "update", {
      ad_personalization: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      analytics_storage: "granted",
    });
  });

  it("pushes an all-denied consent update", () => {
    updateGoogleConsent({ ads: false, analytics: false });

    expect(gtag).toHaveBeenCalledWith("consent", "update", {
      ad_personalization: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      analytics_storage: "denied",
    });
  });

  it("queues through the stub when gtag.js has not loaded yet", () => {
    delete window.gtag;

    updateGoogleConsent({ ads: false, analytics: true });

    expect(window.dataLayer).toHaveLength(1);
  });
});

describe("buildGtagConsentBootstrapScript", () => {
  /** Executes the exact source string a consumer would inline into the page. */
  function runScript(script: string): void {
    // oxlint-disable-next-line no-implied-eval -- verifying the literal script text is valid, running JS, not eval'ing untrusted input
    new Function(script)();
  }

  function consentDefaultParams(): Record<string, unknown> {
    const calls = (window.dataLayer ?? []) as Array<ArrayLike<unknown>>;

    return calls[0]?.[2] as Record<string, unknown>;
  }

  function gtagScriptElement(): HTMLScriptElement | null {
    return document.querySelector('script[src^="https://www.googletagmanager.com/gtag/js"]');
  }

  afterEach(() => {
    delete window.dataLayer;
    delete window.gtag;
    window.localStorage.clear();

    for (const script of document.querySelectorAll('script[src^="https://www.googletagmanager.com/gtag/js"]')) {
      script.remove();
    }
  });

  it("applies the literal defaultConsent and always loads gtag.js (advanced Consent Mode)", () => {
    const script = buildGtagConsentBootstrapScript({
      config: BOOTSTRAP_CONFIG,
      defaultConsent: { ads: false, analytics: true },
      gaMeasurementId: "G-TEST123",
    });

    runScript(script);

    expect(consentDefaultParams()).toEqual({
      ad_personalization: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      analytics_storage: "granted",
    });
    expect(gtagScriptElement()?.src).toBe("https://www.googletagmanager.com/gtag/js?id=G-TEST123");
  });

  it("still loads gtag.js when the default denies analytics (advanced Consent Mode)", () => {
    const script = buildGtagConsentBootstrapScript({
      config: BOOTSTRAP_CONFIG,
      defaultConsent: { ads: false, analytics: false },
      gaMeasurementId: "G-TEST123",
    });

    runScript(script);

    expect(consentDefaultParams().analytics_storage).toBe("denied");
    // consent default + js + config — tag loads for cookieless pings / modeling
    expect(window.dataLayer).toHaveLength(3);
    expect(gtagScriptElement()?.src).toBe("https://www.googletagmanager.com/gtag/js?id=G-TEST123");
  });

  it("lets a live GPC signal deny ads over a stored grant", () => {
    window.localStorage.setItem(
      "k",
      JSON.stringify({ decision: { ads: true, analytics: true }, policyVersion: "1", timestamp: 0 }),
    );
    Object.defineProperty(navigator, "globalPrivacyControl", { configurable: true, value: true });

    try {
      runScript(
        buildGtagConsentBootstrapScript({
          config: BOOTSTRAP_CONFIG,
          defaultConsent: { ads: false, analytics: false },
          gaMeasurementId: "G-TEST123",
        }),
      );
    } finally {
      Reflect.deleteProperty(navigator, "globalPrivacyControl");
    }

    expect(consentDefaultParams()).toEqual({
      ad_personalization: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      analytics_storage: "granted",
    });
  });

  it("prefers a stored decision over defaultConsent", () => {
    window.localStorage.setItem(
      "k",
      JSON.stringify({ decision: { ads: false, analytics: true }, policyVersion: "1", timestamp: 0 }),
    );

    const script = buildGtagConsentBootstrapScript({
      config: BOOTSTRAP_CONFIG,
      defaultConsent: { ads: false, analytics: false },
      gaMeasurementId: "G-TEST123",
    });

    runScript(script);

    expect(consentDefaultParams().analytics_storage).toBe("granted");
    expect(gtagScriptElement()).not.toBeNull();
  });

  it("ignores a stored decision recorded under a superseded policy version", () => {
    window.localStorage.setItem(
      "k",
      JSON.stringify({ decision: { ads: false, analytics: true }, policyVersion: "0", timestamp: 0 }),
    );

    const script = buildGtagConsentBootstrapScript({
      config: BOOTSTRAP_CONFIG,
      defaultConsent: { ads: false, analytics: false },
      gaMeasurementId: "G-TEST123",
    });

    runScript(script);

    expect(consentDefaultParams().analytics_storage).toBe("denied");
  });

  describe("maxDecisionAgeDays (spec-consent V10)", () => {
    const DAY_MS = 86_400_000;
    const NOW = Date.UTC(2026, 0, 1);

    function runWithStoredAge(ageMs: number, maxDecisionAgeDays: number | undefined): void {
      window.localStorage.setItem(
        "k",
        JSON.stringify({ decision: { ads: false, analytics: true }, policyVersion: "1", timestamp: NOW - ageMs }),
      );
      vi.useFakeTimers({ now: NOW, toFake: ["Date"] });

      try {
        runScript(
          buildGtagConsentBootstrapScript({
            config: maxDecisionAgeDays === undefined ? BOOTSTRAP_CONFIG : { ...BOOTSTRAP_CONFIG, maxDecisionAgeDays },
            defaultConsent: { ads: false, analytics: false },
            gaMeasurementId: "G-TEST123",
          }),
        );
      } finally {
        vi.useRealTimers();
      }
    }

    it("applies a stored decision exactly maxDecisionAgeDays old", () => {
      runWithStoredAge(180 * DAY_MS, 180);

      expect(consentDefaultParams().analytics_storage).toBe("granted");
    });

    it("falls back to defaultConsent for a decision one millisecond older", () => {
      runWithStoredAge(180 * DAY_MS + 1, 180);

      expect(consentDefaultParams().analytics_storage).toBe("denied");
    });

    it("falls back to defaultConsent for a record without a numeric timestamp", () => {
      window.localStorage.setItem(
        "k",
        JSON.stringify({ decision: { ads: false, analytics: true }, policyVersion: "1", timestamp: "0" }),
      );
      runScript(
        buildGtagConsentBootstrapScript({
          config: { ...BOOTSTRAP_CONFIG, maxDecisionAgeDays: 180 },
          defaultConsent: { ads: false, analytics: false },
          gaMeasurementId: "G-TEST123",
        }),
      );

      expect(consentDefaultParams().analytics_storage).toBe("denied");
    });

    it("applies a record of any age when no maximum is configured", () => {
      runWithStoredAge(10_000 * DAY_MS, undefined);

      expect(consentDefaultParams().analytics_storage).toBe("granted");
    });
  });

  it("queues onto a custom dataLayerName and passes l= to gtag.js", () => {
    const script = buildGtagConsentBootstrapScript({
      config: BOOTSTRAP_CONFIG,
      dataLayerName: "appDataLayer",
      defaultConsent: { ads: false, analytics: true },
      gaMeasurementId: "G-TEST123",
    });

    runScript(script);

    const customLayer = dataLayerNamed("appDataLayer");

    expect(customLayer).toHaveLength(3);
    expect(Array.from(customLayer[0]!)).toEqual([
      "consent",
      "default",
      {
        ad_personalization: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        analytics_storage: "granted",
      },
    ]);
    expect(gtagScriptElement()?.src).toContain("l=appDataLayer");

    Reflect.deleteProperty(window, "appDataLayer");
  });

  it("sets nonce on the injected gtag.js script when provided", () => {
    const script = buildGtagConsentBootstrapScript({
      config: BOOTSTRAP_CONFIG,
      defaultConsent: { ads: false, analytics: true },
      gaMeasurementId: "G-TEST123",
      nonce: "csp-nonce-1",
    });

    runScript(script);

    expect(gtagScriptElement()?.nonce).toBe("csp-nonce-1");
  });

  it("passes debug_mode on config when debugMode is true", () => {
    const script = buildGtagConsentBootstrapScript({
      config: BOOTSTRAP_CONFIG,
      debugMode: true,
      defaultConsent: { ads: false, analytics: true },
      gaMeasurementId: "G-TEST123",
    });

    runScript(script);

    const calls = (window.dataLayer ?? []) as Array<ArrayLike<unknown>>;
    const configCall = Array.from(calls[2]!);

    expect(configCall).toEqual(["config", "G-TEST123", { debug_mode: true }]);
  });
});

describe("clearGoogleAnalyticsCookies", () => {
  const originalUrl = globalThis.location.href;

  /** Moves the jsdom document to `url`, so its cookie jar applies that host's domain rules. */
  function visit(url: string): void {
    const dom: unknown = Reflect.get(globalThis, "jsdom");
    const reconfigure: unknown = typeof dom === "object" && dom !== null ? Reflect.get(dom, "reconfigure") : undefined;

    if (typeof reconfigure !== "function") {
      throw new TypeError("the jsdom environment exposes no reconfigurable instance");
    }

    Reflect.apply(reconfigure, dom, [{ url }]);
  }

  /** Records every `document.cookie` write the call under test makes. */
  function recordCookieWrites(): Array<string> {
    const writes: Array<string> = [];

    vi.spyOn(document, "cookie", "set").mockImplementation((value: string) => {
      writes.push(value);
      // The prototype's own setter, run on `document`, still applies the write to the jar.
      Reflect.set(Document.prototype, "cookie", value, document);
    });

    return writes;
  }

  function expireAll(): void {
    for (const cookie of document.cookie.split("; ")) {
      const name = cookie.split("=")[0];
      const labels = globalThis.location.hostname.split(".");

      document.cookie = `${name}=; path=/; max-age=0`;

      for (let index = 0; index < labels.length; index += 1) {
        document.cookie = `${name}=; path=/; max-age=0; domain=${labels.slice(index).join(".")}`;
      }
    }
  }

  afterEach(() => {
    vi.restoreAllMocks();
    expireAll();
    visit(originalUrl);
  });

  it("expires _ga and _ga_* cookies and leaves unrelated cookies alone", () => {
    document.cookie = "_ga=GA1.1.1; path=/";
    document.cookie = "_ga_TEST123=GS1.1.1; path=/";
    document.cookie = "other=keep; path=/";

    clearGoogleAnalyticsCookies();

    expect(document.cookie.includes("_ga=")).toBe(false);
    expect(document.cookie.includes("_ga_TEST123=")).toBe(false);
    expect(document.cookie.includes("other=keep")).toBe(true);
  });

  it("expires the registrable-domain cookies GA4 writes from a subdomain", () => {
    visit("https://docs.hub.codefastlabs.com/");
    document.cookie = "_ga=GA1.1.1; path=/; domain=codefastlabs.com";
    document.cookie = "_ga_TEST123=GS1.1.1; path=/; domain=codefastlabs.com";
    document.cookie = "_ga_OTHER=GS1.1.2; path=/; domain=hub.codefastlabs.com";
    document.cookie = "other=keep; path=/; domain=codefastlabs.com";

    clearGoogleAnalyticsCookies();

    expect(document.cookie).toBe("other=keep");
  });

  it("expires both the host-only and the domain cookie on an apex host", () => {
    visit("https://codefastlabs.com/");
    document.cookie = "_ga=GA1.1.1; path=/; domain=codefastlabs.com";
    document.cookie = "_ga_TEST123=GS1.1.1; path=/";

    clearGoogleAnalyticsCookies();

    expect(document.cookie).toBe("");
  });

  it("expires the host-only cookies GA4 writes on localhost", () => {
    visit("http://localhost:3000/");
    document.cookie = "_ga=GA1.1.1; path=/";

    clearGoogleAnalyticsCookies();

    expect(document.cookie).toBe("");
  });

  it("expires a preview host's cookies without ever setting one on its public suffix", () => {
    visit("https://my-app-git-feature.vercel.app/");
    document.cookie = "_ga=GA1.1.1; path=/; domain=my-app-git-feature.vercel.app";
    document.cookie = "_ga_TEST123=GS1.1.1; path=/";
    // The cookie jar refuses a public-suffix domain, as a browser does.
    document.cookie = "_ga_SUFFIX=GS1.1.1; path=/; domain=vercel.app";
    expect(document.cookie).not.toContain("_ga_SUFFIX");

    const writes = recordCookieWrites();

    clearGoogleAnalyticsCookies();

    expect(document.cookie).toBe("");
    expect(writes.length).toBeGreaterThan(0);
    expect(writes.every((write) => write.includes("max-age=0"))).toBe(true);
  });

  it.each(["http://127.0.0.1:3000/", "http://[::1]:3000/"])("writes only the host-only expiry on IP host %s", (url) => {
    visit(url);
    document.cookie = "_ga=GA1.1.1; path=/";

    const writes = recordCookieWrites();

    clearGoogleAnalyticsCookies();

    expect(document.cookie).toBe("");
    expect(writes).toEqual(["_ga=; path=/; max-age=0"]);
  });
});

describe("ensureGtag / loadGtagScript", () => {
  afterEach(() => {
    delete window.dataLayer;
    delete window.gtag;
    Reflect.deleteProperty(window, "appDataLayer");

    for (const script of document.querySelectorAll('script[src^="https://www.googletagmanager.com/gtag/js"]')) {
      script.remove();
    }
  });

  it("ensureGtag creates the named dataLayer and a gtag stub that pushes onto it", () => {
    const gtag = ensureGtag({ dataLayerName: "appDataLayer" });

    expect(gtag).toBeTypeOf("function");
    gtag?.("js", new Date());

    const layer = dataLayerNamed("appDataLayer");

    expect(layer).toHaveLength(1);
    expect(Array.from(layer[0]!)[0]).toBe("js");
  });

  it("loadGtagScript queues config, injects gtag.js with nonce, and enables debug_mode", () => {
    loadGtagScript({
      dataLayerName: "appDataLayer",
      debugMode: true,
      gaMeasurementId: "G-TEST123",
      nonce: "csp-nonce-2",
    });

    const layer = dataLayerNamed("appDataLayer");
    const configCall = Array.from(layer[1]!);
    const script = document.querySelector<HTMLScriptElement>('script[src^="https://www.googletagmanager.com/gtag/js"]');

    expect(configCall).toEqual(["config", "G-TEST123", { debug_mode: true }]);
    expect(script?.src).toContain("id=G-TEST123");
    expect(script?.src).toContain("l=appDataLayer");
    expect(script?.nonce).toBe("csp-nonce-2");
  });

  it("loadGtagScript is idempotent — a second call does not append another script", () => {
    loadGtagScript({ gaMeasurementId: "G-TEST123" });
    loadGtagScript({ gaMeasurementId: "G-TEST123" });

    expect(document.querySelectorAll('script[src^="https://www.googletagmanager.com/gtag/js"]')).toHaveLength(1);
  });
});
