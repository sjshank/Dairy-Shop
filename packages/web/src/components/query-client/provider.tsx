import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useEffect, useState } from "react";
import { ApiRequestError } from "@/resources/base";
import { authStore } from "@/stores/auth";
import { cartStore } from "@/stores/cart";
import { checkoutStore } from "@/stores/checkout";
import { statusAlertStore } from "@/stores/status-alert";

/**
 * Signs the user out when the API rejects the token (expired, revoked or tampered with).
 * Requests made while signed out also get 401s (for example a wrong password), so only a request
 * that actually carried a token counts.
 * @param error - query or mutation error
 * @returns true when the error was a rejected session and has been handled
 */
const handleExpiredSession = (error: Error): boolean => {
  const { token, actions } = authStore.getState();
  if (!(error instanceof ApiRequestError) || error.statusCode !== 401 || !token) return false;

  actions.clearSession();
  statusAlertStore.getState().actions.show("Your session has expired. Please sign in again.", "warning");
  return true;
};

/**
 * Creates the QueryClient. A global `MutationCache.onError` turns failed mutations into a snackbar
 * using the mutation `meta` (LPS does the same through `onMutate` context + StatusAlertContext).
 * @returns configured query client
 */
const createQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: { refetchOnWindowFocus: false, retry: 1 },
    },
    queryCache: new QueryCache({ onError: (error) => void handleExpiredSession(error) }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (handleExpiredSession(error)) return;
        const meta = mutation.meta;
        if (meta?.silent) return;
        const prefix = meta ? `Failed to ${meta.action} ${meta.resource}` : "Request failed";
        statusAlertStore.getState().actions.show(`${prefix}: ${error.message}`, "error");
      },
    }),
  });

/**
 * Provides the TanStack QueryClient to the app. When the session ends, everything that belonged
 * to that user (cached carts and orders, the stored cart id, the checkout draft) is discarded so
 * the next person on this browser never sees it.
 * @param props - children
 * @param props.children - app tree
 * @returns provider
 */
export const DairyQueryClientProvider = ({ children }: { children: ReactNode }): ReactNode => {
  const [queryClient] = useState(createQueryClient);

  useEffect(
    () =>
      authStore.subscribe((state, previous) => {
        if (!previous.token || state.token) return;
        cartStore.getState().actions.clearCartId();
        checkoutStore.getState().actions.reset();
        // Clearing straight away makes still-mounted queries refetch with no token (a burst of 401s);
        // by the next tick React has re-rendered them as disabled.
        setTimeout(() => queryClient.clear(), 0);
      }),
    [queryClient],
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};
