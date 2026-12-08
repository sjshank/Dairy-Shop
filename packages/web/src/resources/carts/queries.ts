import { useQuery, UseQueryResult } from "@tanstack/react-query";
import { useEffect } from "react";
import { ApiRequestError } from "@/resources/base";
import { cartStore, useCartId } from "@/stores/cart";
import { API } from "./api";
import { cartKeys } from "./defaults";
import { CartModel } from "./models";

/**
 * Fetches the current cart (id from the zustand cart store).
 * If the stored cart no longer exists or was already checked out, the id is discarded so a fresh
 * cart is created on the next "add to cart".
 * @returns query result (idle when there is no cart yet)
 */
export const useCart = (): UseQueryResult<CartModel> => {
  const cartId = useCartId();
  const query = useQuery({
    queryKey: cartKeys.detail(cartId ?? ""),
    queryFn: () => API.findById(cartId!),
    enabled: !!cartId,
    retry: (count, error) => !(error instanceof ApiRequestError && error.statusCode === 404) && count < 2,
  });

  const isGone = query.error instanceof ApiRequestError && query.error.statusCode === 404;
  const isCheckedOut = query.data?.status === "CHECKED_OUT";

  useEffect(() => {
    if (isGone || isCheckedOut) cartStore.getState().actions.clearCartId();
  }, [isGone, isCheckedOut]);

  return query;
};
