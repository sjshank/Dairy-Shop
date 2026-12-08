import { useMutation, UseMutationResult, useQueryClient } from "@tanstack/react-query";
import { cartKeys } from "@/resources/carts/defaults";
import { API } from "./api";
import { productKeys } from "./defaults";
import { ProductModel, ProductWriteModel } from "./models";

/**
 * Creates a product, caches it and refreshes product lists.
 * @returns mutation
 */
export const useCreateProduct = (): UseMutationResult<ProductModel, Error, ProductWriteModel> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["products", "create"],
    mutationFn: (product: ProductWriteModel) => API.create(product),
    meta: { resource: "product", action: "create", silent: true },
    onSuccess: (data) => {
      queryClient.setQueryData(productKeys.detail(data.id), data);
      return queryClient.invalidateQueries({ queryKey: productKeys.lists() });
    },
  });
};

/**
 * Updates a product; also refreshes carts since price/stock shown in the cart may change.
 * @returns mutation
 */
export const useUpdateProduct = (): UseMutationResult<ProductModel, Error, { id: string; product: ProductWriteModel }> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["products", "update"],
    mutationFn: ({ id, product }) => API.update(id, product),
    meta: { resource: "product", action: "update", silent: true },
    onSuccess: (data) => {
      queryClient.setQueryData(productKeys.detail(data.id), data);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: productKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: cartKeys.all }),
      ]);
    },
  });
};

/**
 * Deletes a product; the backend removes it from carts, so carts are refreshed too.
 * @returns mutation
 */
export const useDeleteProduct = (): UseMutationResult<void, Error, string> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["products", "delete"],
    mutationFn: (id: string) => API.delete(id),
    meta: { resource: "product", action: "delete" },
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: productKeys.detail(id) });
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: productKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: cartKeys.all }),
      ]);
    },
  });
};
