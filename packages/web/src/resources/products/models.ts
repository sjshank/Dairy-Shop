import { ResourceModel } from "@/resources/base";

/** Product categories (must match the backend `ProductCategory` enum). */
export type ProductCategory = "MILK" | "CHEESE" | "YOGURT" | "BUTTER" | "CREAM" | "GHEE";

/** Product as returned by the API. */
export interface ProductModel extends ResourceModel {
  sku: string;
  name: string;
  description: string;
  category: ProductCategory;
  price: number;
  unit: string;
  stockQuantity: number;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Payload for create/update (`POST /products`, `PUT /products/{id}`). */
export type ProductWriteModel = Pick<
  ProductModel,
  "sku" | "name" | "description" | "category" | "price" | "unit" | "stockQuantity" | "imageUrl"
>;

/** Filters for the product list (`GET /products?search=&category=`). */
export interface ProductFiltersModel {
  search: string;
  category: ProductCategory | "";
}
