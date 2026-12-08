import { UserRole } from "@dairy/dal/schemas";
import { jwtVerify, SignJWT } from "jose";
import { z } from "zod";
import { rolesFor, type RequestUser } from "./utilities.js";

const ALGORITHM = "HS256";
const ISSUER = "dairy-shop-api";
const AUDIENCE = "dairy-shop-web";
const DEFAULT_EXPIRES_IN = "8h";
const MIN_SECRET_LENGTH = 32;

/** Custom claims carried by the token; `sub` is the user id. */
const claimsSchema = z.object({
  sub: z.uuid(),
  email: z.string(),
  name: z.string(),
  role: z.enum(UserRole),
});

/** The account fields a token is issued for. */
export interface TokenSubject {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

/**
 * Reads the signing key. A missing or short secret is a server misconfiguration, so it throws
 * (-> 500) instead of being treated like an invalid token (-> 401).
 * @returns HMAC key
 */
const getSecret = (): Uint8Array => {
  const { JWT_SECRET } = process.env;
  if (!JWT_SECRET || JWT_SECRET.length < MIN_SECRET_LENGTH) {
    throw new Error(`JWT_SECRET must be set to at least ${MIN_SECRET_LENGTH} characters`);
  }
  return new TextEncoder().encode(JWT_SECRET);
};

/**
 * Signs a short-lived access token (HS256).
 * @param subject - account the token is issued for
 * @returns compact JWT
 */
export const signAccessToken = async ({ id, email, name, role }: TokenSubject): Promise<string> =>
  new SignJWT({ email, name, role })
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(id)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_EXPIRES_IN ?? DEFAULT_EXPIRES_IN)
    .sign(getSecret());

/**
 * Verifies signature, issuer, audience and expiry, then maps the claims to the caller.
 * @param token - compact JWT from the `Authorization` header
 * @returns the caller, or null when the token is invalid or expired
 */
export const verifyAccessToken = async (token: string): Promise<RequestUser | null> => {
  const secret = getSecret();
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: [ALGORITHM], issuer: ISSUER, audience: AUDIENCE });
    const claims = claimsSchema.safeParse(payload);
    if (!claims.success) return null;
    const { sub, email, name, role } = claims.data;
    return { id: sub, email, name, roles: rolesFor(role) };
  } catch {
    return null;
  }
};
