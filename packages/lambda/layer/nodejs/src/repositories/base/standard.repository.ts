import { DeepPartial, FindOptionsWhere } from "typeorm";
import { ApiError } from "../../models/api-models.js";
import { StatusCodes } from "../../utils/utilities.js";
import ReadRepository, { type Entity } from "./read.repository.js";

/** Read/write repository base (mirrors LPS `StandardRepository`). */
export default abstract class StandardRepository<T extends Entity> extends ReadRepository<T> {
  /**
   * Inserts a new entity.
   * @param entity - entity to insert
   * @returns saved entity (with generated columns populated)
   */
  public async create(entity: DeepPartial<T>): Promise<T> {
    return this.repository.save(this.repository.create(entity));
  }

  /**
   * Merges `changes` into an existing entity and saves it.
   * @param id - entity id
   * @param changes - fields to update
   * @returns updated entity
   */
  public async update(id: string, changes: DeepPartial<T>): Promise<T> {
    const current = await this.getOneByIdOrFail(id);
    return this.repository.save(this.repository.merge(current, changes));
  }

  /**
   * Deletes an entity by id or throws 404.
   * @param id - entity id
   */
  public async delete(id: string): Promise<void> {
    const { affected } = await this.repository.delete({ id } as FindOptionsWhere<T>);
    if (!affected) {
      throw new ApiError(`${this.repository.metadata.name} ${id} not found`, StatusCodes.NOT_FOUND);
    }
  }
}
