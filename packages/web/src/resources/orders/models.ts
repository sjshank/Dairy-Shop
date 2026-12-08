/** A line in a placed order (price snapshot). */
export interface OrderItemModel {
  id: string;
  productId: string | null;
  sku: string;
  productName: string;
  unit: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

/** Order as returned by the API. */
export interface OrderModel {
  id: string;
  orderNumber: string;
  status: "PLACED" | "CANCELLED";
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  notes: string | null;
  items: OrderItemModel[];
  itemCount: number;
  subtotal: number;
  tax: number;
  total: number;
  createdAt: string;
}

/** Payload for `POST /orders`. */
export interface PlaceOrderModel {
  cartId: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  notes?: string;
}

/** One entry of `errorDetails.shortages` returned when stock ran out during checkout. */
export interface StockShortageModel {
  productId: string;
  productName: string;
  requested: number;
  available: number;
}
