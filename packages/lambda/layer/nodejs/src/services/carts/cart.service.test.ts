import { CartStatus, ProductCategory } from "@dairy/dal/schemas";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type CartItemRepository from "../../repositories/cart-item.repository.js";
import type CartRepository from "../../repositories/cart.repository.js";
import type ProductRepository from "../../repositories/product.repository.js";
import { ApiError } from "../../models/api-models.js";
import { StatusCodes } from "../../utils/utilities.js";
import CartService from "./cart.service.js";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const CART_ID = "22222222-2222-4222-8222-222222222222";
const PRODUCT_ID = "33333333-3333-4333-8333-333333333333";
const product = {
  id: PRODUCT_ID,
  sku: "CHEESE-1",
  name: "Cheddar",
  category: ProductCategory.CHEESE,
  unit: "200 g",
  imageUrl: null,
  price: 4.99,
  stockQuantity: 5,
};

describe("CartService", () => {
  let carts: Record<string, ReturnType<typeof vi.fn>>;
  let items: Record<string, ReturnType<typeof vi.fn>>;
  let products: Record<string, ReturnType<typeof vi.fn>>;
  let service: CartService;

  beforeEach(() => {
    carts = { getOwnedOrFail: vi.fn(), getWithItemsOrFail: vi.fn(), create: vi.fn() };
    items = { findLine: vi.fn(), create: vi.fn(), update: vi.fn(), deleteLine: vi.fn(), deleteAllForCart: vi.fn() };
    products = { getOneByIdOrFail: vi.fn().mockResolvedValue(product) };
    service = new CartService(
      carts as unknown as CartRepository,
      items as unknown as CartItemRepository,
      products as unknown as ProductRepository,
    );
    carts.getOwnedOrFail!.mockResolvedValue({ id: CART_ID, status: CartStatus.ACTIVE });
    carts.getWithItemsOrFail!.mockResolvedValue({ id: CART_ID, status: CartStatus.ACTIVE, items: [] });
  });

  it("maps a cart to a DTO with server-side totals", () => {
    const dto = CartService.toCartDto({
      id: CART_ID,
      status: CartStatus.ACTIVE,
      items: [{ id: "i1", productId: PRODUCT_ID, quantity: 2, product }],
    } as never);

    expect(dto).toMatchObject({ itemCount: 2, subtotal: 9.98, tax: 0.5, total: 10.48 });
    expect(dto.items[0]).toMatchObject({ productName: "Cheddar", lineTotal: 9.98 });
  });

  it("merges quantities when the product is already in the cart", async () => {
    items.findLine!.mockResolvedValue({ id: "line-1", quantity: 2 });

    await service.addItem(USER_ID, CART_ID, { productId: PRODUCT_ID, quantity: 1 });

    expect(carts.getOwnedOrFail).toHaveBeenCalledWith(CART_ID, USER_ID);
    expect(items.update).toHaveBeenCalledWith("line-1", { quantity: 3 });
    expect(items.create).not.toHaveBeenCalled();
  });

  it("rejects quantities above available stock with 409", async () => {
    items.findLine!.mockResolvedValue({ id: "line-1", quantity: 4 });

    await expect(service.addItem(USER_ID, CART_ID, { productId: PRODUCT_ID, quantity: 2 })).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it("returns 404 when the cart belongs to another user", async () => {
    carts.getOwnedOrFail!.mockRejectedValue(new ApiError("Cart not found", StatusCodes.NOT_FOUND));

    await expect(service.addItem(USER_ID, CART_ID, { productId: PRODUCT_ID, quantity: 1 })).rejects.toMatchObject({
      statusCode: 404,
    });
    expect(items.create).not.toHaveBeenCalled();
  });

  it("refuses to modify a checked-out cart", async () => {
    carts.getOwnedOrFail!.mockResolvedValue({ id: CART_ID, status: CartStatus.CHECKED_OUT });

    await expect(service.removeItem(USER_ID, CART_ID, PRODUCT_ID)).rejects.toMatchObject({ statusCode: 409 });
    expect(items.deleteLine).not.toHaveBeenCalled();
  });
});
