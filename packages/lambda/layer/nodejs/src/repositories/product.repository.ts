import { DairyORM } from "@dairy/dal";
import { Product } from "@dairy/dal/entity";
import { ProductQueryParamDto } from "@dairy/dal/schemas";
import { singleton } from "tsyringe";
import { Brackets } from "typeorm";
import StandardRepository from "./base/standard.repository.js";

/** Data access for `Products`. */
@singleton()
export default class ProductRepository extends StandardRepository<Product> {
  /**
   * @param dataSource - shared ORM (injected by tsyringe)
   */
  public constructor(dataSource: DairyORM) {
    super(dataSource.getRepository(Product));
  }

  /**
   * Lists products filtered by free-text search (name/SKU/description) and category, ordered by name.
   * @param query - filters
   * @returns matching products
   */
  public async search({ search, category }: ProductQueryParamDto): Promise<Product[]> {
    const qb = this.repository.createQueryBuilder("p").orderBy("p.name", "ASC");

    if (category) qb.andWhere("p.category = :category", { category });
    if (search) {
      // Escape LIKE wildcards so user input is matched literally.
      const term = `%${search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      qb.andWhere(
        new Brackets((w) => {
          w.where("p.name ILIKE :term", { term })
            .orWhere("p.sku ILIKE :term", { term })
            .orWhere("p.description ILIKE :term", { term });
        }),
      );
    }
    return qb.getMany();
  }

  /**
   * Finds a product by its unique SKU.
   * @param sku - stock keeping unit
   * @returns product or null
   */
  public async findBySku(sku: string): Promise<Product | null> {
    return this.repository.findOneBy({ sku });
  }
}
