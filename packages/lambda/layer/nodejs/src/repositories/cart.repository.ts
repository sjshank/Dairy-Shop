import { DairyORM } from "@dairy/dal";
import { Cart } from "@dairy/dal/entity";
import { singleton } from "tsyringe";
import { ApiError } from "../models/api-models.js";
import { StatusCodes } from "../utils/utilities.js";
import StandardRepository from "./base/standard.repository.js";

/** Data access for `Carts`. */
@singleton()
export default class CartRepository extends StandardRepository<Cart> {
  /**
   * @param dataSource - shared ORM (injected by tsyringe)
   */
  public constructor(dataSource: DairyORM) {
    super(dataSource.getRepository(Cart));
  }

  /**
   * Loads a cart the user owns, or throws 404 (a cart owned by someone else looks the same as a missing one).
   * @param cartId - cart id
   * @param userId - owner id
   * @returns cart
   */
  public async getOwnedOrFail(cartId: string, userId: string): Promise<Cart> {
    const cart = await this.repository.findOneBy({ id: cartId, userId });
    if (!cart) throw new ApiError(`Cart ${cartId} not found`, StatusCodes.NOT_FOUND);
    return cart;
  }

  /**
   * Loads an owned cart with its items and their products (items oldest first) or throws 404.
   * @param cartId - cart id
   * @param userId - owner id
   * @returns cart with relations
   */
  public async getWithItemsOrFail(cartId: string, userId: string): Promise<Cart> {
    const cart = await this.repository.findOne({
      where: { id: cartId, userId },
      relations: { items: { product: true } },
      order: { items: { createdAt: "ASC" } },
    });
    if (!cart) throw new ApiError(`Cart ${cartId} not found`, StatusCodes.NOT_FOUND);
    return cart;
  }
}
