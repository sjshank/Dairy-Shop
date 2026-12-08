import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";

/** Client-side cart state. Only the cart id lives here; cart contents are server state (TanStack Query). */
export interface CartStoreModel {
  cartId: string | null;
  actions: {
    setCartId: (cartId: string) => void;
    clearCartId: () => void;
  };
}

/** Cart store persisted in localStorage so the cart survives page reloads. */
export const cartStore = create<CartStoreModel>()(
  persist(
    (set) => ({
      cartId: null,
      actions: {
        setCartId: (cartId) => set({ cartId }),
        clearCartId: () => set({ cartId: null }),
      },
    }),
    {
      name: "dairy-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ cartId: state.cartId }),
    },
  ),
);

/**
 * Current cart id (or null when no cart has been created yet).
 * @returns cart id
 */
export const useCartId = (): string | null => cartStore((state) => state.cartId);

/**
 * Cart store actions.
 * @returns actions
 */
export const useCartActions = (): CartStoreModel["actions"] => cartStore(useShallow((state) => state.actions));
