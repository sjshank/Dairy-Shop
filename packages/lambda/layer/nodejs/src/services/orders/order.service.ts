import { Cart, CartItem, Order, OrderItem, Product } from "@dairy/dal/entity";
import { CartStatus, OrderDto, OrderStatus, PostOrderDto } from "@dairy/dal/schemas";
import { singleton } from "tsyringe";
import { In } from "typeorm";
import { ApiError } from "../../models/api-models.js";
import OrderRepository from "../../repositories/order.repository.js";
import { calculateLineTotal, calculateTotals } from "../../utils/pricing.js";
import { StatusCodes } from "../../utils/utilities.js";

/** Business logic for checkout and order history. */
@singleton()
export default class OrderService {
  /**
   * @param orderRepository - order data access (injected)
   */
  public constructor(private orderRepository: OrderRepository) {}

  /**
   * Converts an active cart into an order inside one transaction:
   * locks the cart and products, validates stock, decrements stock, snapshots prices into
   * order lines, and marks the cart as checked out. Any failure rolls everything back.
   * @param userId - owner id (the cart must belong to this user)
   * @param data - validated checkout payload
   * @returns the placed order
   */
  public async placeOrder(userId: string, data: PostOrderDto): Promise<OrderDto> {
    const orderId = await this.orderRepository.runInTransaction(async (manager) => {
      const cart = await manager.getRepository(Cart).findOne({
        where: { id: data.cartId, userId },
        lock: { mode: "pessimistic_write" },
      });
      if (!cart) throw new ApiError(`Cart ${data.cartId} not found`, StatusCodes.NOT_FOUND);
      if (cart.status !== CartStatus.ACTIVE) {
        throw new ApiError("Cart has already been checked out", StatusCodes.CONFLICT);
      }

      const lines = await manager
        .getRepository(CartItem)
        .find({ where: { cartId: cart.id }, order: { createdAt: "ASC" } });
      if (lines.length === 0) throw new ApiError("Cart is empty", StatusCodes.BAD_REQUEST);

      // Lock products in a stable order to avoid deadlocks between concurrent checkouts.
      const products = await manager.getRepository(Product).find({
        where: { id: In(lines.map((line) => line.productId)) },
        order: { id: "ASC" },
        lock: { mode: "pessimistic_write" },
      });
      const productsById = new Map(products.map((product) => [product.id, product]));

      const shortages = lines
        .map((line) => ({ line, product: productsById.get(line.productId) }))
        .filter(({ line, product }) => !product || product.stockQuantity < line.quantity)
        .map(({ line, product }) => ({
          productId: line.productId,
          productName: product?.name ?? "Unknown product",
          requested: line.quantity,
          available: product?.stockQuantity ?? 0,
        }));
      if (shortages.length > 0) {
        throw new ApiError("Some items are no longer available in the requested quantity", StatusCodes.CONFLICT, {
          shortages,
        });
      }

      const orderItems = lines.map((line) => {
        const product = productsById.get(line.productId)!;
        product.stockQuantity -= line.quantity;
        return manager.getRepository(OrderItem).create({
          productId: product.id,
          sku: product.sku,
          productName: product.name,
          unit: product.unit,
          unitPrice: product.price,
          quantity: line.quantity,
          lineTotal: calculateLineTotal(product.price, line.quantity),
        });
      });
      await manager.getRepository(Product).save(products);

      const totals = calculateTotals(orderItems.map((item) => item.lineTotal));
      const order = await manager.getRepository(Order).save(
        manager.getRepository(Order).create({
          status: OrderStatus.PLACED,
          userId,
          customerName: data.customerName,
          customerEmail: data.customerEmail,
          shippingAddress: data.shippingAddress,
          notes: data.notes || null,
          ...totals,
          items: orderItems,
        }),
      );

      cart.status = CartStatus.CHECKED_OUT;
      await manager.getRepository(Cart).save(cart);
      return order.id;
    });

    return this.getOne(userId, orderId);
  }

  /**
   * Gets one of the user's orders with its lines.
   * @param userId - owner id
   * @param id - order id
   * @returns order (404 if missing or not owned by the user)
   */
  public async getOne(userId: string, id: string): Promise<OrderDto> {
    return (await this.orderRepository.getOwnedOrFail(id, userId)).toDto();
  }

  /**
   * Lists the user's orders, newest first.
   * @param userId - owner id
   * @returns orders
   */
  public async getAll(userId: string): Promise<OrderDto[]> {
    return (await this.orderRepository.getAllWithItems(userId)).map((order) => order.toDto());
  }
}
