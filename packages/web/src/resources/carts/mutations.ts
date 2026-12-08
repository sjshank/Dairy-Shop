import { useMutation, UseMutationResult, useQueryClient } from "@tanstack/react-query";
import { ApiRequestError } from "@/resources/base";
import { cartStore } from "@/stores/cart";
import { API } from "./api";
import { cartKeys } from "./defaults";
import { CartModel } from "./models";

/**
 * Returns the stored cart id, creating a cart first when there is none.
 * @returns cart id
 */
const ensureCartId = async (): Promise<string> => {
  const { cartId, actions } = cartStore.getState();
  if (cartId) return cartId;
  const cart = await API.create();
  actions.setCartId(cart.id);
  return cart.id;
};

/**
 * Hook returning a function that writes a cart response into the query cache
 * (every cart endpoint returns the full cart, so no refetch is needed).
 * @returns cache writer
 */
const useSetCartData = () => {
  const queryClient = useQueryClient();
  return (cart: CartModel) => queryClient.setQueryData(cartKeys.detail(cart.id), cart);
};

/**
 * Adds a product to the cart, lazily creating the cart. If the stored cart is gone (404) or already
 * checked out (409), a new cart is created and the add is retried once.
 * @returns mutation
 */
export const useAddToCart = (): UseMutationResult<CartModel, Error, { productId: string; quantity: number }> => {
  const setCartData = useSetCartData();

  return useMutation({
    mutationKey: ["carts", "addItem"],
    mutationFn: async ({ productId, quantity }) => {
      const cartId = await ensureCartId();
      try {
        return await API.addItem(cartId, productId, quantity);
      } catch (error) {
        const staleCart =
          error instanceof ApiRequestError &&
          ((error.statusCode === 404 && error.message.startsWith("Cart")) ||
            (error.statusCode === 409 && error.message.includes("checked out")));
        if (!staleCart) throw error;
        cartStore.getState().actions.clearCartId();
        return API.addItem(await ensureCartId(), productId, quantity);
      }
    },
    meta: { resource: "item", action: "add to cart" },
    onSuccess: setCartData,
  });
};

/**
 * Sets the quantity of a cart line.
 * @returns mutation
 */
export const useUpdateCartItem = (): UseMutationResult<
  CartModel,
  Error,
  { cartId: string; productId: string; quantity: number }
> => {
  const setCartData = useSetCartData();

  return useMutation({
    mutationKey: ["carts", "updateItem"],
    mutationFn: ({ cartId, productId, quantity }) => API.updateItem(cartId, productId, quantity),
    meta: { resource: "cart item", action: "update" },
    onSuccess: setCartData,
  });
};

/**
 * Removes a product from the cart.
 * @returns mutation
 */
export const useRemoveCartItem = (): UseMutationResult<CartModel, Error, { cartId: string; productId: string }> => {
  const setCartData = useSetCartData();

  return useMutation({
    mutationKey: ["carts", "removeItem"],
    mutationFn: ({ cartId, productId }) => API.removeItem(cartId, productId),
    meta: { resource: "cart item", action: "remove" },
    onSuccess: setCartData,
  });
};

/**
 * Empties the cart.
 * @returns mutation
 */
export const useClearCart = (): UseMutationResult<CartModel, Error, string> => {
  const setCartData = useSetCartData();

  return useMutation({
    mutationKey: ["carts", "clear"],
    mutationFn: (cartId: string) => API.clear(cartId),
    meta: { resource: "cart", action: "clear" },
    onSuccess: setCartData,
  });
};
