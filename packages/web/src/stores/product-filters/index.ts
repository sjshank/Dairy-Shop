import { defaultProductFilters, ProductCategory, ProductFiltersModel } from "@/resources/products";
import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";

/** UI state for the product list filters. */
export interface ProductFiltersStoreModel extends ProductFiltersModel {
  actions: {
    setSearch: (search: string) => void;
    setCategory: (category: ProductCategory | "") => void;
    reset: () => void;
  };
}

/** Filter store - kept outside the page so filters survive navigating to a product and back. */
export const productFiltersStore = create<ProductFiltersStoreModel>()((set) => ({
  ...defaultProductFilters,
  actions: {
    setSearch: (search) => set({ search }),
    setCategory: (category) => set({ category }),
    reset: () => set({ ...defaultProductFilters }),
  },
}));

/**
 * Current filter values.
 * @returns filters
 */
export const useProductFilters = (): ProductFiltersModel =>
  productFiltersStore(useShallow(({ search, category }) => ({ search, category })));

/**
 * Filter actions.
 * @returns actions
 */
export const useProductFiltersActions = (): ProductFiltersStoreModel["actions"] =>
  productFiltersStore(useShallow((state) => state.actions));
