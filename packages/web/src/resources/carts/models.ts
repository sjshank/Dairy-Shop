import { ProductCategory } from "@/resources/products";

/** A line in the cart, enriched with live product data. */
export interface CartItemModel {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  category: ProductCategory;
  unit: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  stockQuantity: number;
}

/** Cart as returned by the API (totals are computed server-side). */
export interface CartModel {
  id: string;
  status: "ACTIVE" | "CHECKED_OUT";
  items: CartItemModel[];
  itemCount: number;
  subtotal: number;
  tax: number;
  total: number;
}
