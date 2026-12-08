/** TanStack Query keys for carts. */
export const cartKeys = {
  all: ["carts"] as const,
  detail: (cartId: string) => [...cartKeys.all, cartId] as const,
};

/** Matches the backend per-line cap. */
export const MAX_QUANTITY_PER_LINE = 99;
