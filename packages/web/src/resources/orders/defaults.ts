/** TanStack Query keys for orders. */
export const orderKeys = {
  all: ["orders"] as const,
  list: () => [...orderKeys.all, "list"] as const,
  graphqlList: () => [...orderKeys.all, "graphql"] as const,
  detail: (id: string) => [...orderKeys.all, "detail", id] as const,
};
