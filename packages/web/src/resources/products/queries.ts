import { keepPreviousData, useQuery, UseQueryResult } from "@tanstack/react-query";
import { API } from "./api";
import { PRODUCTS_STALE_TIME, productKeys } from "./defaults";
import { ProductFiltersModel, ProductModel } from "./models";

const PRODUCTS_QUERY = `query Products($params: ProductParams) {
  products(params: $params) {
    id
    sku
    name
    description
    category
    price
    unit
    stockQuantity
    imageUrl
    createdAt
    updatedAt
  }
}`;

const PRODUCT_QUERY = `query Product($id: ID!) {
  product(id: $id) {
    id
    sku
    name
    description
    category
    price
    unit
    stockQuantity
    imageUrl
    createdAt
    updatedAt
  }
}`;

type ProductGraphqlParams = {
  search?: string;
  category?: Exclude<ProductFiltersModel["category"], "">;
};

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

/**
 * Fetches the product list from graphql; keeps the previous list visible while new filters load.
 * @param filters - list filters
 * @returns query result
 */
export const useGraphqlProducts = (filters: ProductFiltersModel): UseQueryResult<ProductModel[]> =>
  useQuery({
    queryKey: productKeys.graphqlList({ ...filters, search: filters.search.trim() }),
    queryFn: async () => {
      const search = filters.search.trim();
      const params: ProductGraphqlParams = {
        ...(search ? { search } : {}),
        ...(filters.category ? { category: filters.category } : {}),
      };
      return API.graphqlSearch({ query: PRODUCTS_QUERY, params });
    },
    staleTime: PRODUCTS_STALE_TIME,
    placeholderData: keepPreviousData,
  });

/**
 * Fetches one product. Disabled until an id is available (router query is empty on first render).
 * @param id - product id
 * @returns query result
 */
export const useGraphqlProduct = (id: string | undefined): UseQueryResult<ProductModel | null> =>
  useQuery({
    queryKey: productKeys.graphqlDetail(id ?? ""),
    queryFn: () => API.findGraphqlOne(PRODUCT_QUERY, "product", { id: id! }),
    enabled: !!id,
  });
