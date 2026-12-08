import { BaseEntity, EntityManager, FindManyOptions, FindOptionsRelations, FindOptionsWhere, Repository as TypeOrmRepository } from "typeorm";
import { ApiError } from "../../models/api-models.js";
import { StatusCodes } from "../../utils/utilities.js";

/** Any entity with a string primary key named `id`. */
export interface Entity extends BaseEntity {
  id: string;
}

/**
 * Read-only repository base (mirrors LPS `ReadRepository`). Wraps a TypeORM repository and
 * converts "not found" into a 404 `ApiError`.
 */
export default abstract class ReadRepository<T extends Entity> {
  protected defaultRelations: FindOptionsRelations<T> | undefined = undefined;

  /**
   * @param repository - TypeORM repository for the entity
   */
  protected constructor(protected readonly repository: TypeOrmRepository<T>) {}

  /**
   * Loads an entity by id or throws 404.
   * @param id - entity id
   * @param relations - relations to load (defaults to `defaultRelations`)
   * @returns entity
   */
  public async getOneByIdOrFail(id: string, relations?: FindOptionsRelations<T>): Promise<T> {
    const entity = await this.repository.findOne({
      where: { id } as FindOptionsWhere<T>,
      relations: relations ?? this.defaultRelations,
    });
    if (!entity) {
      throw new ApiError(`${this.repository.metadata.name} ${id} not found`, StatusCodes.NOT_FOUND);
    }
    return entity;
  }

  /**
   * Finds the first entity matching the criteria.
   * @param where - filter
   * @returns entity or null
   */
  public async getOneBy(where: FindOptionsWhere<T>): Promise<T | null> {
    return this.repository.findOneBy(where);
  }

  /**
   * Lists entities.
   * @param options - TypeORM find options
   * @returns entities
   */
  public async getMany(options?: FindManyOptions<T>): Promise<T[]> {
    return this.repository.find(options);
  }

  /**
   * Runs `work` inside a database transaction; everything done through `manager` commits or rolls back together.
   * @param work - unit of work
   * @returns result of `work`
   */
  public async runInTransaction<R>(work: (manager: EntityManager) => Promise<R>): Promise<R> {
    return this.repository.manager.transaction(work);
  }
}
