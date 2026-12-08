import { ProductDto, PostProductDto, ProductQueryParamDto, PutProductDto } from "@dairy/dal/schemas";
import { singleton } from "tsyringe";
import { ApiError } from "../../models/api-models.js";
import ProductRepository from "../../repositories/product.repository.js";
import { StatusCodes } from "../../utils/utilities.js";

/** Business logic for the product catalogue. */
@singleton()
export default class ProductService {
  /**
   * @param productRepository - product data access (injected)
   */
  public constructor(private productRepository: ProductRepository) {}

  /**
   * Creates a product. SKUs must be unique.
   * @param data - validated product payload
   * @returns created product
   */
  public async create(data: PostProductDto): Promise<ProductDto> {
    await this.assertSkuAvailable(data.sku);
    const product = await this.productRepository.create({ ...data, imageUrl: data.imageUrl ?? null });
    return product.toDto();
  }

  /**
   * Gets one product.
   * @param id - product id
   * @returns product (404 if missing)
   */
  public async getOne(id: string): Promise<ProductDto> {
    return (await this.productRepository.getOneByIdOrFail(id)).toDto();
  }

  /**
   * Finds a product by SKU (used by the seed script for idempotency).
   * @param sku - stock keeping unit
   * @returns product or null
   */
  public async findBySku(sku: string): Promise<ProductDto | null> {
    return (await this.productRepository.findBySku(sku))?.toDto() ?? null;
  }

  /**
   * Lists products, optionally filtered.
   * @param query - search/category filters
   * @returns products ordered by name
   */
  public async search(query: ProductQueryParamDto): Promise<ProductDto[]> {
    return (await this.productRepository.search(query)).map((product) => product.toDto());
  }

  /**
   * Replaces a product's editable fields.
   * @param id - product id
   * @param data - validated product payload
   * @returns updated product
   */
  public async update(id: string, data: PutProductDto): Promise<ProductDto> {
    const current = await this.productRepository.getOneByIdOrFail(id);
    if (current.sku !== data.sku) await this.assertSkuAvailable(data.sku);
    const updated = await this.productRepository.update(id, { ...data, imageUrl: data.imageUrl ?? null });
    return updated.toDto();
  }

  /**
   * Deletes a product. Cart lines referencing it are removed by FK cascade;
   * historical order lines keep their snapshot with `productId = null`.
   * @param id - product id
   */
  public async delete(id: string): Promise<void> {
    await this.productRepository.delete(id);
  }

  /**
   * Throws 409 when a SKU is already used.
   * @param sku - SKU to check
   */
  private async assertSkuAvailable(sku: string): Promise<void> {
    if (await this.productRepository.findBySku(sku)) {
      throw new ApiError(`A product with SKU "${sku}" already exists`, StatusCodes.CONFLICT);
    }
  }
}
