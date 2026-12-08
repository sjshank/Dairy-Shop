import type { ProductCategory } from "@/resources/products";

/** Display metadata for a product category. */
export interface CategoryMeta {
  label: string;
  emoji: string;
  color: string;
}

/** Category label, emoji (used as the product image fallback) and accent colour. */
export const CATEGORY_META: Record<ProductCategory, CategoryMeta> = {
  MILK: { label: "Milk", emoji: "🥛", color: "#e3f2fd" },
  CHEESE: { label: "Cheese", emoji: "🧀", color: "#fff8e1" },
  YOGURT: { label: "Yogurt", emoji: "🍶", color: "#f3e5f5" },
  BUTTER: { label: "Butter", emoji: "🧈", color: "#fffde7" },
  CREAM: { label: "Cream", emoji: "🍦", color: "#fce4ec" },
  GHEE: { label: "Ghee", emoji: "🫙", color: "#fff3e0" },
};
