import { DairyORM } from "@dairy/dal";
import { CartItem } from "@dairy/dal/entity";
import { singleton } from "tsyringe";
import StandardRepository from "./base/standard.repository.js";

/** Data access for `CartItems`. */
@singleton()
export default class CartItemRepository extends StandardRepository<CartItem> {
  /**
   * @param dataSource - shared ORM (injected by tsyringe)
   */
  public constructor(dataSource: DairyORM) {
    super(dataSource.getRepository(CartItem));
  }

  /**
   * Finds the line for a product in a cart.
   * @param cartId - cart id
   * @param productId - product id
   * @returns cart item or null
   */
  public async findLine(cartId: string, productId: string): Promise<CartItem | null> {
    return this.repository.findOneBy({ cartId, productId });
  }

  /**
   * Removes a product line from a cart (no-op if absent).
   * @param cartId - cart id
   * @param productId - product id
   */
  public async deleteLine(cartId: string, productId: string): Promise<void> {
    await this.repository.delete({ cartId, productId });
  }

  /**
   * Removes every line from a cart.
   * @param cartId - cart id
   */
  public async deleteAllForCart(cartId: string): Promise<void> {
    await this.repository.delete({ cartId });
  }
}
