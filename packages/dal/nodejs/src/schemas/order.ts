import { z } from "zod";
import { createBaseResponseSchema } from "./base.js";
import { OrderStatus } from "./enums.js";

/** Body accepted by `POST /orders` - converts an active cart into an order. */
export const postOrderDtoSchema = z.object({
  cartId: z.uuid(),
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.email().max(254),
  shippingAddress: z.string().trim().min(5).max(500),
  notes: z.string().trim().max(1000).optional(),
});

/** Order line - a snapshot of the product at the time of purchase. */
export const orderItemDtoSchema = z.object({
  id: z.uuid(),
  productId: z.uuid().nullable(),
  sku: z.string(),
  productName: z.string(),
  unit: z.string(),
  unitPrice: z.number(),
  quantity: z.number().int(),
  lineTotal: z.number(),
});

/** Order as returned by the API. */
export const orderDtoSchema = z.object({
  id: z.uuid(),
  orderNumber: z.string(),
  status: z.enum(OrderStatus),
  customerName: z.string(),
  customerEmail: z.string(),
  shippingAddress: z.string(),
  notes: z.string().nullable(),
  items: z.array(orderItemDtoSchema),
  itemCount: z.number().int(),
  subtotal: z.number(),
  tax: z.number(),
  total: z.number(),
  createdAt: z.string(),
});

/** Path parameters for `/orders/{orderId}`. */
export const orderIdPathParamDtoSchema = z.object({
  orderId: z.uuid(),
});

export const orderResponseDtoSchema = createBaseResponseSchema(orderDtoSchema);
export const ordersResponseDtoSchema = createBaseResponseSchema(z.array(orderDtoSchema));

export type PostOrderDto = z.infer<typeof postOrderDtoSchema>;
export type OrderItemDto = z.infer<typeof orderItemDtoSchema>;
export type OrderDto = z.infer<typeof orderDtoSchema>;
export type OrderIdPathParamDto = z.infer<typeof orderIdPathParamDtoSchema>;
