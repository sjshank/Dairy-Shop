/** Product categories offered by the dairy shop. */
export enum ProductCategory {
  MILK = "MILK",
  CHEESE = "CHEESE",
  YOGURT = "YOGURT",
  BUTTER = "BUTTER",
  CREAM = "CREAM",
  GHEE = "GHEE",
}

/** Lifecycle of a shopping cart. A cart becomes `CHECKED_OUT` once converted into an order. */
export enum CartStatus {
  ACTIVE = "ACTIVE",
  CHECKED_OUT = "CHECKED_OUT",
}

/** Account roles. Customers shop; admins additionally manage the catalogue. */
export enum UserRole {
  ADMIN = "ADMIN",
  CUSTOMER = "CUSTOMER",
}

/** Lifecycle of an order. Only `PLACED` is produced today; the rest leave room for fulfilment flows. */
export enum OrderStatus {
  PLACED = "PLACED",
  CANCELLED = "CANCELLED",
}
