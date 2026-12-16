import { BaseApi } from "@/resources/base";
import { ProductFiltersModel, ProductModel, ProductWriteModel } from "./models";

type ProductGraphqlParams = {
  search?: string;
  category?: Exclude<ProductFiltersModel["category"], "">;
};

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

  /**
   * Lists products matching the filters.
   * @param filters - search text and category
   * @returns products
   */
  public async graphqlSearch({
    query,
    params,
  }: {
    query: string;
    params: ProductGraphqlParams;
  }): Promise<ProductModel[]> {
    return this.getGraphqlAll<"products", { products: ProductModel[] }, { params: ProductGraphqlParams }>(
      query,
      "products",
      { params },
    );
  }
}

export const API = new ProductsApi();
