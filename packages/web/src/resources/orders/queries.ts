import { useQuery, UseQueryResult } from "@tanstack/react-query";
import { API } from "./api";
import { orderKeys } from "./defaults";
import { OrderModel } from "./models";

const ORDERS_GRAPHQL_QUERY = `
  query {
    orders {
      id
      createdAt
      customerName
      itemCount
      status
      orderNumber
      total
    }
  }
`;

/**
 * Fetches all orders (newest first).
 * @returns query result
 */
export const useOrders = (): UseQueryResult<OrderModel[]> =>
  useQuery({
    queryKey: orderKeys.list(),
    queryFn: () => API.getAll(),
    staleTime: 1000 * 60 * 0.03, // 1.8 seconds
  });

/**
 * Fetches one order.
 * @param id - order id (query disabled until available)
 * @returns query result
 */
export const useOrder = (id: string | undefined): UseQueryResult<OrderModel> =>
  useQuery({ queryKey: orderKeys.detail(id ?? ""), queryFn: () => API.findById(id!), enabled: !!id });

/**
 * Fetches all orders (newest first).
 * @returns query result
 */
export const useGraphqlOrders = (): UseQueryResult<OrderModel[]> =>
  useQuery({
    queryKey: orderKeys.graphqlList(),
    queryFn: async () => {
      const response = await API.getGraphqlAll(ORDERS_GRAPHQL_QUERY, "orders", {});
      return response;
    },
    staleTime: 1000 * 60 * 0.03, // 1.8 seconds
  });
