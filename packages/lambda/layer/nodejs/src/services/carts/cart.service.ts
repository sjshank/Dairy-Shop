import { Cart } from "@dairy/dal/entity";
import { CartDto, CartStatus, PostCartItemDto, PutCartItemDto } from "@dairy/dal/schemas";
import { singleton } from "tsyringe";
import { ApiError } from "../../models/api-models.js";
import CartItemRepository from "../../repositories/cart-item.repository.js";
import CartRepository from "../../repositories/cart.repository.js";
import ProductRepository from "../../repositories/product.repository.js";
import { calculateLineTotal, calculateTotals } from "../../utils/pricing.js";
import { StatusCodes } from "../../utils/utilities.js";

/** Maximum units of a single product per cart line. */
export const MAX_QUANTITY_PER_LINE = 99;

/** Business logic for shopping carts. Every operation is limited to the cart's owner. */
@singleton()
export default class CartService {
  /**
   * @param cartRepository - cart data access (injected)
   * @param cartItemRepository - cart line data access (injected)
   * @param productRepository - product data access (injected)
   */
  public constructor(
    private cartRepository: CartRepository,
    private cartItemRepository: CartItemRepository,
    private productRepository: ProductRepository,
  ) {}

  /**
   * Creates an empty active cart owned by the user.
   * @param userId - owner id
   * @returns the new cart
   */
  public async create(userId: string): Promise<CartDto> {
    const cart = await this.cartRepository.create({ status: CartStatus.ACTIVE, userId });
    cart.items = [];
    return CartService.toCartDto(cart);
  }

  /**
   * Gets a cart with live product data and totals.
   * @param userId - owner id
   * @param cartId - cart id
   * @returns cart (404 if missing or not owned by the user)
   */
  public async getOne(userId: string, cartId: string): Promise<CartDto> {
    return CartService.toCartDto(await this.cartRepository.getWithItemsOrFail(cartId, userId));
  }

  /**
   * Adds units of a product to the cart, merging with an existing line.
   * @param userId - owner id
   * @param cartId - cart id
   * @param data - product and quantity to add
   * @returns updated cart
   */
  public async addItem(userId: string, cartId: string, { productId, quantity }: PostCartItemDto): Promise<CartDto> {
    await this.getActiveCartOrFail(userId, cartId);
    const product = await this.productRepository.getOneByIdOrFail(productId);
    const line = await this.cartItemRepository.findLine(cartId, productId);
    const newQuantity = (line?.quantity ?? 0) + quantity;

    CartService.assertQuantity(newQuantity, product.stockQuantity, product.name);

    if (line) {
      await this.cartItemRepository.update(line.id, { quantity: newQuantity });
    } else {
      await this.cartItemRepository.create({ cartId, productId, quantity: newQuantity });
    }
    return this.getOne(userId, cartId);
  }

  /**
   * Sets the absolute quantity of a product already in the cart.
   * @param userId - owner id
   * @param cartId - cart id
   * @param productId - product id
   * @param data - new quantity
   * @returns updated cart
   */
  public async updateItem(
    userId: string,
    cartId: string,
    productId: string,
    { quantity }: PutCartItemDto,
  ): Promise<CartDto> {
    await this.getActiveCartOrFail(userId, cartId);
    const line = await this.cartItemRepository.findLine(cartId, productId);
    if (!line) throw new ApiError("Product is not in the cart", StatusCodes.NOT_FOUND);

    const product = await this.productRepository.getOneByIdOrFail(productId);
    CartService.assertQuantity(quantity, product.stockQuantity, product.name);

    await this.cartItemRepository.update(line.id, { quantity });
    return this.getOne(userId, cartId);
  }

  /**
   * Removes a product from the cart (idempotent).
   * @param userId - owner id
   * @param cartId - cart id
   * @param productId - product id
   * @returns updated cart
   */
  public async removeItem(userId: string, cartId: string, productId: string): Promise<CartDto> {
    await this.getActiveCartOrFail(userId, cartId);
    await this.cartItemRepository.deleteLine(cartId, productId);
    return this.getOne(userId, cartId);
  }

  /**
   * Removes every product from the cart.
   * @param userId - owner id
   * @param cartId - cart id
   * @returns the emptied cart
   */
  public async clear(userId: string, cartId: string): Promise<CartDto> {
    await this.getActiveCartOrFail(userId, cartId);
    await this.cartItemRepository.deleteAllForCart(cartId);
    return this.getOne(userId, cartId);
  }

  /**
   * Maps a cart (with `items.product` loaded) to its DTO and computes totals from current prices.
   * @param cart - cart entity
   * @returns cart DTO
   */
  public static toCartDto(cart: Cart): CartDto {
    const items = (cart.items ?? []).map((item) => ({
      id: item.id,
      productId: item.productId,
      sku: item.product.sku,
      productName: item.product.name,
      category: item.product.category,
      unit: item.product.unit,
      imageUrl: item.product.imageUrl ?? null,
      unitPrice: item.product.price,
      quantity: item.quantity,
      lineTotal: calculateLineTotal(item.product.price, item.quantity),
      stockQuantity: item.product.stockQuantity,
    }));

    return {
      id: cart.id,
      status: cart.status,
      items,
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      ...calculateTotals(items.map((item) => item.lineTotal)),
    };
  }

  /**
   * Loads a cart the user owns and ensures it can still be modified.
   * @param userId - owner id
   * @param cartId - cart id
   * @returns cart entity
   */
  private async getActiveCartOrFail(userId: string, cartId: string): Promise<Cart> {
    const cart = await this.cartRepository.getOwnedOrFail(cartId, userId);
    if (cart.status !== CartStatus.ACTIVE) {
      throw new ApiError("Cart has already been checked out", StatusCodes.CONFLICT);
    }
    return cart;
  }

  /**
   * Validates a line quantity against the per-line cap and available stock.
   * @param quantity - requested quantity
   * @param stock - units in stock
   * @param productName - for the error message
   */
  private static assertQuantity(quantity: number, stock: number, productName: string): void {
    if (quantity > MAX_QUANTITY_PER_LINE) {
      throw new ApiError(`You can add at most ${MAX_QUANTITY_PER_LINE} units per product`, StatusCodes.BAD_REQUEST);
    }
    if (quantity > stock) {
      throw new ApiError(`Only ${stock} unit(s) of "${productName}" in stock`, StatusCodes.CONFLICT);
    }
  }
}
