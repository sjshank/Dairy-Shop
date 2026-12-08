import { DairyORM } from "@dairy/dal";
import { Order } from "@dairy/dal/entity";
import { singleton } from "tsyringe";
import { ApiError } from "../models/api-models.js";
import { StatusCodes } from "../utils/utilities.js";
import StandardRepository from "./base/standard.repository.js";

/** Data access for `Orders`. */
@singleton()
export default class OrderRepository extends StandardRepository<Order> {
  protected defaultRelations = { items: true };

  /**
   * @param dataSource - shared ORM (injected by tsyringe)
   */
  public constructor(dataSource: DairyORM) {
    super(dataSource.getRepository(Order));
  }

  /**
   * Lists a user's orders with their items, newest first.
   * @param userId - owner id
   * @returns orders
   */
  public async getAllWithItems(userId: string): Promise<Order[]> {
    return this.repository.find({ where: { userId }, relations: { items: true }, order: { createdAt: "DESC" } });
  }

  /**
   * Loads an order the user owns, with items, or throws 404.
   * @param orderId - order id
   * @param userId - owner id
   * @returns order
   */
  public async getOwnedOrFail(orderId: string, userId: string): Promise<Order> {
    const order = await this.repository.findOne({ where: { id: orderId, userId }, relations: { items: true } });
    if (!order) throw new ApiError(`Order ${orderId} not found`, StatusCodes.NOT_FOUND);
    return order;
  }
}
