import { useQuery, UseQueryResult } from "@tanstack/react-query";
import { API } from "./api";
import { orderKeys } from "./defaults";
import { OrderModel } from "./models";

/**
 * Fetches all orders (newest first).
 * @returns query result
 */
export const useOrders = (): UseQueryResult<OrderModel[]> =>
  useQuery({ queryKey: orderKeys.list(), queryFn: () => API.getAll() });

/**
 * Fetches one order.
 * @param id - order id (query disabled until available)
 * @returns query result
 */
export const useOrder = (id: string | undefined): UseQueryResult<OrderModel> =>
  useQuery({ queryKey: orderKeys.detail(id ?? ""), queryFn: () => API.findById(id!), enabled: !!id });
