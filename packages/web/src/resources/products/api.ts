import { BaseApi } from "@/resources/base";
import { ProductFiltersModel, ProductModel, ProductWriteModel } from "./models";

/** REST client for `/products`. */
class ProductsApi extends BaseApi<ProductModel, ProductWriteModel> {
  public constructor() {
    super("/products");
  }

  /**
   * Lists products matching the filters.
   * @param filters - search text and category
   * @returns products
   */
  public async search({ search, category }: ProductFiltersModel): Promise<ProductModel[]> {
    return this.getAll({ search: search.trim() || undefined, category: category || undefined });
  }
}

export const API = new ProductsApi();
