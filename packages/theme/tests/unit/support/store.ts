import type { AppearanceState } from "#appearance";
import type { AppearanceStore } from "#appearance-store";

/** A store that always reports `state`, for rendering a consumer without a provider. */
export function staticAppearanceStore(state: AppearanceState): AppearanceStore {
  return {
    getServerSnapshot: () => state,
    getSnapshot: () => state,
    subscribe: () => () => {},
  };
}
