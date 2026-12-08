import { StoreApi, UseBoundStore } from "zustand";
import { useShallow } from "zustand/react/shallow";

/**
 * Builds a typed selector hook that uses shallow comparison, so components only re-render
 * when the selected slice actually changes.
 * @param store - zustand store hook
 * @returns selector hook
 */
export const createBaseSelectors =
  <State>(store: UseBoundStore<StoreApi<State>>) =>
  <Selected>(selector: (state: State) => Selected): Selected =>
    store(useShallow(selector));
