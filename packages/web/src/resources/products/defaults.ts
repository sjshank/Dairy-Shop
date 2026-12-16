import { ProductCategory, ProductFiltersModel, ProductWriteModel } from "./models";

/** How long product lists are considered fresh. */
export const PRODUCTS_STALE_TIME = 1000 * 30;

/** Ordered list of categories for selects and filters. */
export const PRODUCT_CATEGORIES: ProductCategory[] = ["MILK", "CHEESE", "YOGURT", "BUTTER", "CREAM", "GHEE"];

/** Empty product form. */
export const defaultProduct: ProductWriteModel = {
  sku: "",
  name: "",
  description: "",
  category: "MILK",
  price: 0,
  unit: "",
  stockQuantity: 0,
  imageUrl: null,
};

/** No filters applied. */
export const defaultProductFilters: ProductFiltersModel = {
  search: "",
  category: "",
};

/** TanStack Query keys for products (hierarchical so lists/details can be invalidated together). */
export const productKeys = {
  all: ["products"] as const,
  lists: () => [...productKeys.all, "list"] as const,
  list: (filters: ProductFiltersModel) => [...productKeys.lists(), filters] as const,
  graphqlList: (filters: ProductFiltersModel) => [...productKeys.lists(), "graphql", filters] as const,
  detail: (id: string) => [...productKeys.all, "detail", id] as const,
  graphqlDetail: (id: string) => [...productKeys.all, "graphql", "detail", id] as const,
};
