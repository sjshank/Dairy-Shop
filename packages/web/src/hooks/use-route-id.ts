import { useRouter } from "next/router";

/**
 * Reads the `?id=` query parameter. Detail pages use query params instead of dynamic routes so the
 * app stays compatible with `output: "export"` (same approach as LPS).
 * @returns id, or undefined until the router is ready
 */
export const useRouteId = (): string | undefined => {
  const { query, isReady } = useRouter();
  if (!isReady) return undefined;
  return typeof query.id === "string" ? query.id : undefined;
};
