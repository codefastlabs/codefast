import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ConsentRecord, ConsentStorage } from "#core/consent";
import type { ConsentConfig } from "#core/consent-config";
import { useConsent } from "#react/use-consent";
import { createMemoryConsentStorage } from "#tests/unit/core/support/memory-consent-storage";

const V1_CONFIG: ConsentConfig = {
  policyVersion: "v1",
  requestedCategories: ["analytics"],
  storageKey: "test-consent",
};
const V1_BOTH_CONFIG: ConsentConfig = { ...V1_CONFIG, requestedCategories: ["ads", "analytics"] };
const V2_CONFIG: ConsentConfig = { ...V1_CONFIG, policyVersion: "v2" };

describe("useConsent", () => {
  it("blocks tracking and needs a prompt under opt-in with no stored decision", () => {
    const { result } = renderHook(() =>
      useConsent({ config: V1_CONFIG, mode: "opt-in", storage: createMemoryConsentStorage() }),
    );

    expect(result.current.decision).toBeUndefined();
    expect(result.current.effectiveConsent).toEqual({ ads: false, analytics: false });
    expect(result.current.isAnalyticsAllowed).toBe(false);
    expect(result.current.isPromptNeeded).toBe(true);
  });

  it("asks again under opt-in once the stored decision is older than the config's maximum age", () => {
    const storage = createMemoryConsentStorage({
      decision: { ads: false, analytics: false },
      policyVersion: "v1",
      timestamp: Date.now() - 181 * 86_400_000,
    });
    const { result } = renderHook(() =>
      useConsent({ config: { ...V1_CONFIG, maxDecisionAgeDays: 180 }, mode: "opt-in", storage }),
    );

    expect(result.current.decision).toBeUndefined();
    expect(result.current.isPromptNeeded).toBe(true);
  });

  it("grants the requested categories by default under opt-out — never the unrequested ones", () => {
    const { result } = renderHook(() =>
      useConsent({ config: V1_CONFIG, mode: "opt-out", storage: createMemoryConsentStorage() }),
    );

    // the config requests only analytics, so ads stays denied.
    expect(result.current.effectiveConsent).toEqual({ ads: false, analytics: true });
    expect(result.current.isAnalyticsAllowed).toBe(true);
    expect(result.current.isPromptNeeded).toBe(false);
  });

  it("honors GPC as an ads opt-out without withdrawing analytics", () => {
    const { result } = renderHook(() =>
      useConsent({
        config: V1_BOTH_CONFIG,
        hasGlobalPrivacyControlSignal: true,
        mode: "opt-out",
        storage: createMemoryConsentStorage(),
      }),
    );

    expect(result.current.effectiveConsent).toEqual({ ads: false, analytics: true });
    expect(result.current.isAnalyticsAllowed).toBe(true);
  });

  it("lets GPC revoke ads over a stored grant, keeping the stored decision itself intact", () => {
    const storage = createMemoryConsentStorage({
      decision: { ads: true, analytics: true },
      policyVersion: "v1",
      timestamp: 0,
    });
    const { rerender, result } = renderHook(
      ({ hasGlobalPrivacyControlSignal }) =>
        useConsent({ config: V1_BOTH_CONFIG, hasGlobalPrivacyControlSignal, mode: "opt-out", storage }),
      { initialProps: { hasGlobalPrivacyControlSignal: false } },
    );

    expect(result.current.effectiveConsent).toEqual({ ads: true, analytics: true });

    rerender({ hasGlobalPrivacyControlSignal: true });

    expect(result.current.effectiveConsent).toEqual({ ads: false, analytics: true });
    expect(result.current.decision).toEqual({ ads: true, analytics: true });
  });

  it("grantAll grants only the requested categories, denyAll denies everything, both call onDecision", () => {
    const storage = createMemoryConsentStorage();
    const onDecision = vi.fn();
    const { result } = renderHook(() => useConsent({ config: V1_CONFIG, mode: "opt-in", onDecision, storage }));

    act(() => {
      result.current.grantAll();
    });

    expect(result.current.isAnalyticsAllowed).toBe(true);
    expect(result.current.isPromptNeeded).toBe(false);
    expect(onDecision).toHaveBeenCalledWith({ ads: false, analytics: true });
    expect(storage.load()?.decision).toEqual({ ads: false, analytics: true });

    act(() => {
      result.current.denyAll();
    });

    expect(result.current.isAnalyticsAllowed).toBe(false);
    expect(onDecision).toHaveBeenCalledWith({ ads: false, analytics: false });
  });

  it("persists a granular per-category choice via saveDecision()", () => {
    const storage = createMemoryConsentStorage();
    const { result } = renderHook(() => useConsent({ config: V1_BOTH_CONFIG, mode: "opt-in", storage }));

    act(() => {
      result.current.saveDecision({ ads: false, analytics: true });
    });

    expect(storage.load()?.decision).toEqual({ ads: false, analytics: true });
    expect(result.current.effectiveConsent).toEqual({ ads: false, analytics: true });
    expect(result.current.isPromptNeeded).toBe(false);
  });

  it("reflects a previously stored decision", () => {
    const storage = createMemoryConsentStorage({
      decision: { ads: false, analytics: true },
      policyVersion: "v1",
      timestamp: 0,
    });
    const { result } = renderHook(() => useConsent({ config: V1_CONFIG, mode: "opt-in", storage }));

    expect(result.current.decision).toEqual({ ads: false, analytics: true });
    expect(result.current.isAnalyticsAllowed).toBe(true);
    expect(result.current.isPromptNeeded).toBe(false);
  });

  it("ignores a decision recorded under an older policy version and re-prompts", () => {
    const storage = createMemoryConsentStorage({
      decision: { ads: false, analytics: true },
      policyVersion: "v1",
      timestamp: 0,
    });
    const { result } = renderHook(() => useConsent({ config: V2_CONFIG, mode: "opt-in", storage }));

    expect(result.current.decision).toBeUndefined();
    expect(result.current.isAnalyticsAllowed).toBe(false);
    expect(result.current.isPromptNeeded).toBe(true);
  });

  it("treats a tampered or legacy string decision as no decision and re-prompts", () => {
    const storage = createMemoryConsentStorage({
      decision: "granted" as never,
      policyVersion: "v1",
      timestamp: 0,
    });
    const { result } = renderHook(() => useConsent({ config: V1_CONFIG, mode: "opt-in", storage }));

    expect(result.current.decision).toBeUndefined();
    expect(result.current.isPromptNeeded).toBe(true);
  });

  it("picks up a decision written outside the hook, e.g. from another tab", () => {
    const storage = createMemoryConsentStorage();
    const { result } = renderHook(() => useConsent({ config: V1_CONFIG, mode: "opt-in", storage }));

    expect(result.current.isPromptNeeded).toBe(true);

    act(() => {
      storage.save({ decision: { ads: false, analytics: true }, policyVersion: "v1", timestamp: 0 });
    });

    expect(result.current.isPromptNeeded).toBe(false);
    expect(result.current.isAnalyticsAllowed).toBe(true);
  });

  it("keeps the decision referentially stable when the storage parses a fresh object per load", () => {
    // Mimics the localStorage-backed storage: JSON round-trip means a new object identity
    // on every load — without the hook's cache, useSyncExternalStore would loop.
    let record: ConsentRecord | undefined = {
      decision: { ads: false, analytics: true },
      policyVersion: "v1",
      timestamp: 0,
    };
    const storage: ConsentStorage = {
      clear: () => undefined,
      load: () => (record ? (JSON.parse(JSON.stringify(record)) as ConsentRecord) : undefined),
      save: (next) => {
        record = next;
      },
      subscribe: () => () => undefined,
    };

    const { rerender, result } = renderHook(() => useConsent({ config: V1_CONFIG, mode: "opt-in", storage }));
    const first = result.current.decision;

    rerender();

    expect(result.current.decision).toBe(first);
  });
});
