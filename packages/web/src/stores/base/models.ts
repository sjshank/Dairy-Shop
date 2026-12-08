/** State shared by every "item" store: the item being edited and whether it was modified. */
export type BaseStoreState<RM, RS> = {
  item: RM;
  modified: boolean;
} & RS;

/** Actions shared by every "item" store. */
export interface BaseStoreActionsModel<RM> {
  reset: () => void;
  resetItem: () => void;
  setItem: (item: RM) => void;
  setModified: (value: boolean) => void;
}

/** Full base store shape (state + `actions` namespace, as in LPS). */
export type BaseStore<RM, RS> = BaseStoreState<RM, RS> & {
  actions: BaseStoreActionsModel<RM>;
};
