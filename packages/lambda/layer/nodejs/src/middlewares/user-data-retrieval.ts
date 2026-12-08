import type middy from "@middy/core";
import { verifyAccessToken } from "../utils/jwt.js";
import type { DairyRequest } from "./utils.js";

const BEARER = /^Bearer\s+(\S+)$/i;

/**
 * Reads the bearer token from the `Authorization` header. Header names are matched
 * case-insensitively because API Gateway preserves the client's casing while Express lower-cases it.
 * @param headers - event headers
 * @returns the token, or undefined when the header is absent or not a bearer credential
 */
const readBearerToken = (headers: Record<string, string | undefined> | null | undefined): string | undefined => {
  const entry = Object.entries(headers ?? {}).find(([name]) => name.toLowerCase() === "authorization");
  return entry?.[1]?.match(BEARER)?.[1];
};

/**
 * Verifies the JWT (signature, expiry, issuer, audience) and attaches the caller to `event.user`.
 * A missing or invalid token leaves `event.user` unset; `resourceLevelPermissionMiddleware`
 * decides whether that is acceptable (public handlers) or a 401.
 * @returns middy middleware
 */
const userDataRetrievalMiddleware = (): middy.MiddlewareObj => {
  const before = async (request: DairyRequest): Promise<void> => {
    const token = readBearerToken(request.event.headers);
    if (!token) return;

    const user = await verifyAccessToken(token);
    if (user) request.event.user = user;
  };

  return { before } as middy.MiddlewareObj;
};

export default userDataRetrievalMiddleware;
