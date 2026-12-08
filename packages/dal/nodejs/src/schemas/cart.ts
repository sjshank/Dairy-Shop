import { z } from "zod";
import { createBaseResponseSchema } from "./base.js";
import { CartStatus, ProductCategory } from "./enums.js";

/** A single line in the cart, enriched with live product data. */
export const cartItemDtoSchema = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  sku: z.string(),
  productName: z.string(),
  category: z.enum(ProductCategory),
  unit: z.string(),
  imageUrl: z.string().nullable(),
  unitPrice: z.number(),
  quantity: z.number().int().positive(),
  lineTotal: z.number(),
  stockQuantity: z.number().int(),
});

/** Cart as returned by the API, including server-computed totals. */
export const cartDtoSchema = z.object({
  id: z.uuid(),
  status: z.enum(CartStatus),
  items: z.array(cartItemDtoSchema),
  itemCount: z.number().int(),
  subtotal: z.number(),
  tax: z.number(),
  total: z.number(),
});

/** Path parameters for `/carts/{cartId}`. */
export const cartIdPathParamDtoSchema = z.object({
  cartId: z.uuid(),
});

/** Path parameters for `/carts/{cartId}/items/{productId}`. */
export const cartItemPathParamDtoSchema = z.object({
  cartId: z.uuid(),
  productId: z.uuid(),
});

/** Body accepted by `POST /carts/{cartId}/items`. Adds to any existing quantity. */
export const postCartItemDtoSchema = z.object({
  productId: z.uuid(),
  quantity: z.number().int().min(1).max(99).default(1),
});

/** Body accepted by `PUT /carts/{cartId}/items/{productId}`. Sets the absolute quantity. */
export const putCartItemDtoSchema = z.object({
  quantity: z.number().int().min(1).max(99),
});

export const cartResponseDtoSchema = createBaseResponseSchema(cartDtoSchema);

export type CartItemDto = z.infer<typeof cartItemDtoSchema>;
export type CartDto = z.infer<typeof cartDtoSchema>;
export type CartIdPathParamDto = z.infer<typeof cartIdPathParamDtoSchema>;
export type CartItemPathParamDto = z.infer<typeof cartItemPathParamDtoSchema>;
export type PostCartItemDto = z.infer<typeof postCartItemDtoSchema>;
export type PutCartItemDto = z.infer<typeof putCartItemDtoSchema>;
