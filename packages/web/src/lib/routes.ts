/** Where users land after signing in when no other destination was requested. */
export const DEFAULT_AFTER_LOGIN = "/products";

/** Pages anyone can open without signing in. */
const PUBLIC_PATHS = new Set(["/", "/products", "/products/detail", "/login", "/register"]);

/** Pages only for signed-out visitors; a signed-in user is sent onwards. */
const GUEST_ONLY_PATHS = new Set(["/login", "/register"]);

/** Pages only admins may open. The API enforces this too; the guard just avoids dead-end screens. */
const ADMIN_PATHS = new Set(["/products/new", "/products/edit"]);

/**
 * Removes a trailing slash (the app exports with `trailingSlash: true`).
 * @param path - router pathname
 * @returns normalised pathname
 */
export const normalizePath = (path: string): string => (path.length > 1 ? path.replace(/\/+$/, "") : path);

/**
 * Whether anyone may open the page without signing in.
 * @param path - router pathname
 * @returns true for public pages
 */
export const isPublicPath = (path: string): boolean => PUBLIC_PATHS.has(normalizePath(path));

/**
 * Whether the page is only for signed-out visitors (sign in / register).
 * @param path - router pathname
 * @returns true for guest-only pages
 */
export const isGuestOnlyPath = (path: string): boolean => GUEST_ONLY_PATHS.has(normalizePath(path));

/**
 * Whether the page is admin-only.
 * @param path - router pathname
 * @returns true for admin pages
 */
export const isAdminPath = (path: string): boolean => ADMIN_PATHS.has(normalizePath(path));

/**
 * Accepts only same-site relative paths as a post-login destination, so a crafted
 * `?redirect=https://evil.example` link cannot send users off the site.
 * @param target - raw `redirect` query value
 * @returns a safe path
 */
export const safeRedirect = (target: unknown): string =>
  typeof target === "string" && /^\/(?![/\\])/.test(target) ? target : DEFAULT_AFTER_LOGIN;

/**
 * Builds the sign-in URL that returns the user to `returnTo` afterwards.
 * @param returnTo - path (with query) to come back to
 * @returns login URL
 */
export const loginUrl = (returnTo: string): string => `/login?redirect=${encodeURIComponent(returnTo)}`;
