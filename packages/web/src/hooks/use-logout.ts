import { useRouter } from "next/router";
import { useCallback } from "react";
import { useAuthActions } from "@/stores/auth";
import { useStatusAlertActions } from "@/stores/status-alert";

/**
 * Returns a function that signs the user out. It navigates to the product list first so the route
 * guard does not bounce the user to the sign-in page; the QueryClient provider then wipes the
 * cached carts, orders and checkout draft.
 * @returns sign-out function
 */
export const useLogout = (): (() => Promise<void>) => {
  const router = useRouter();
  const { clearSession } = useAuthActions();
  const { show } = useStatusAlertActions();

  return useCallback(async () => {
    await router.replace("/products");
    clearSession();
    show("You have been signed out.", "info");
  }, [router, clearSession, show]);
};
