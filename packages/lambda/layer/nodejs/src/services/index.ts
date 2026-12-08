// Re-exported so handlers can `container.resolve(ProductService)` via `@dairy/lib/services`.
export { default as AuthService } from "./auth/auth.service.js";
export { default as CartService } from "./carts/cart.service.js";
export { default as OrderService } from "./orders/order.service.js";
export { default as ProductService } from "./products/product.service.js";
