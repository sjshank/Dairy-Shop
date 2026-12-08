import { StateCreator } from "zustand";
import { BaseStore, BaseStoreState } from "./models";

/**
 * Creates the reusable part of an "item" store (mirrors LPS `createBaseStore`).
 * Feature stores spread this and add their own actions.
 * @param initialItem - initial/blank item
 * @param extraState - extra state fields for the feature store
 * @returns zustand state creator
 */
export const createBaseStore = <RM, RS extends object>(
  initialItem: RM,
  extraState?: RS,
): StateCreator<BaseStore<RM, RS>> => {
  const initialState: BaseStoreState<RM, RS> = {
    item: { ...initialItem },
    modified: false,
    ...(extraState as RS),
  };

  return (set) => ({
    ...initialState,
    actions: {
      setItem: (item: RM) => set((state) => ({ ...state, item, modified: false })),
      resetItem: () => set((state) => ({ ...state, item: initialState.item })),
      setModified: (value: boolean) => set((state) => ({ ...state, modified: value })),
      reset: () => set(() => ({ ...initialState })),
    },
  });
};
