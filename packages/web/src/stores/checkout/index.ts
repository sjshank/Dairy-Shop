import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import { BaseStore, createBaseSelectors, createBaseStore } from "@/stores/base";

/** Customer details captured on the checkout page. */
export interface CheckoutFormModel {
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  notes: string;
}

export const defaultCheckoutForm: CheckoutFormModel = {
  customerName: "",
  customerEmail: "",
  shippingAddress: "",
  notes: "",
};

/** Checkout store = base item store + a field updater. */
export interface CheckoutStoreModel extends BaseStore<CheckoutFormModel, object> {
  actions: BaseStore<CheckoutFormModel, object>["actions"] & {
    updateField: <K extends keyof CheckoutFormModel>(field: K, value: CheckoutFormModel[K]) => void;
  };
}

/**
 * Checkout draft built on `createBaseStore` (LPS pattern). Persisted in sessionStorage so the
 * customer can go back to the cart and return without losing what they typed.
 */
export const checkoutStore = create<CheckoutStoreModel>()(
  persist(
    (set, get, api) => {
      const base = createBaseStore<CheckoutFormModel, object>(defaultCheckoutForm)(set, get, api);
      return {
        ...base,
        actions: {
          ...base.actions,
          updateField: (field, value) =>
            set((state) => ({ ...state, item: { ...state.item, [field]: value }, modified: true })),
        },
      };
    },
    {
      name: "dairy-checkout",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ item: state.item, modified: state.modified }),
    },
  ),
);

export const useCheckoutSelector = createBaseSelectors(checkoutStore);

/**
 * Current checkout form values.
 * @returns form values
 */
export const useCheckoutForm = (): CheckoutFormModel => useCheckoutSelector((state) => state.item);

/**
 * Checkout store actions.
 * @returns actions
 */
export const useCheckoutActions = (): CheckoutStoreModel["actions"] => checkoutStore(useShallow((state) => state.actions));
