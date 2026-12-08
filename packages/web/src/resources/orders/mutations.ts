import { useMutation, UseMutationResult, useQueryClient } from "@tanstack/react-query";
import { cartKeys } from "@/resources/carts/defaults";
import { productKeys } from "@/resources/products/defaults";
import { cartStore } from "@/stores/cart";
import { checkoutStore } from "@/stores/checkout";
import { API } from "./api";
import { orderKeys } from "./defaults";
import { OrderModel, PlaceOrderModel } from "./models";

/**
 * Submits the cart as an order. On success: caches the order, forgets the (now checked-out) cart,
 * clears the checkout draft and refreshes products because stock levels changed.
 * @returns mutation
 */
export const usePlaceOrder = (): UseMutationResult<OrderModel, Error, PlaceOrderModel> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["orders", "create"],
    mutationFn: (order: PlaceOrderModel) => API.create(order),
    meta: { resource: "order", action: "place", silent: true },
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order);
      cartStore.getState().actions.clearCartId();
      checkoutStore.getState().actions.reset();
      queryClient.removeQueries({ queryKey: cartKeys.all });
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: productKeys.all }),
        queryClient.invalidateQueries({ queryKey: orderKeys.list() }),
      ]);
    },
  });
};
