import { keepPreviousData, useQuery, UseQueryResult } from "@tanstack/react-query";
import { API } from "./api";
import { PRODUCTS_STALE_TIME, productKeys } from "./defaults";
import { ProductFiltersModel, ProductModel } from "./models";

/**
 * Query options for a filtered product list (reusable for prefetching).
 * @param filters - list filters
 * @returns query options
 */
export const getProductsQueryOptions = (filters: ProductFiltersModel) => ({
  queryKey: productKeys.list(filters),
  queryFn: () => API.search(filters),
  staleTime: PRODUCTS_STALE_TIME,
});

/**
 * Fetches the product list; keeps the previous list visible while new filters load.
 * @param filters - list filters
 * @returns query result
 */
export const useProducts = (filters: ProductFiltersModel): UseQueryResult<ProductModel[]> =>
  useQuery({ ...getProductsQueryOptions(filters), placeholderData: keepPreviousData });

/**
 * Fetches one product. Disabled until an id is available (router query is empty on first render).
 * @param id - product id
 * @returns query result
 */
export const useProduct = (id: string | undefined): UseQueryResult<ProductModel> =>
  useQuery({
    queryKey: productKeys.detail(id ?? ""),
    queryFn: () => API.findById(id!),
    enabled: !!id,
  });
