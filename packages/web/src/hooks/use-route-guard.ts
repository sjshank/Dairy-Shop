import { useRouter } from "next/router";
import { useEffect } from "react";
import { DEFAULT_AFTER_LOGIN, isAdminPath, isGuestOnlyPath, isPublicPath, loginUrl, safeRedirect } from "@/lib/routes";
import { useAuthUser } from "@/stores/auth";
import { useStatusAlertActions } from "@/stores/status-alert";

/**
 * Client-side route guard (the app is a static export, so there is no server to redirect).
 * Signed-out visitors are sent to sign in, signed-in users leave the sign-in pages, and non-admins
 * are kept off admin pages. This is only convenience: the API rejects the same requests with 401/403.
 * @returns true when the current page may render
 */
export const useRouteGuard = (): boolean => {
  const router = useRouter();
  const user = useAuthUser();
  const { show } = useStatusAlertActions();
  const { pathname, asPath, query, isReady } = router;

  const forbidden = !!user && isAdminPath(pathname) && user.role !== "ADMIN";
  let redirectTo: string | null = null;
  if (isReady) {
    if (user && isGuestOnlyPath(pathname)) redirectTo = safeRedirect(query.redirect);
    else if (!user && !isPublicPath(pathname)) redirectTo = loginUrl(asPath);
    else if (forbidden) redirectTo = DEFAULT_AFTER_LOGIN;
  }

  useEffect(() => {
    if (!redirectTo) return;
    if (forbidden) show("That page is only for admins.", "warning");
    void router.replace(redirectTo);
  }, [redirectTo, forbidden, router, show]);

  return isReady && redirectTo === null;
};
