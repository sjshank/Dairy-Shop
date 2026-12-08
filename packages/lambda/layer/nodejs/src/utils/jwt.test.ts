import { UserRole } from "@dairy/dal/schemas";
import { SignJWT } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signAccessToken, verifyAccessToken } from "./jwt.js";

const SECRET = "0123456789abcdef0123456789abcdef";
const OTHER_SECRET = "fedcba9876543210fedcba9876543210";
const subject = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "ann@example.com",
  name: "Ann",
  role: UserRole.CUSTOMER,
};

/**
 * Signs a token with arbitrary claims for negative tests.
 * @param options - claim overrides
 * @param options.secret - signing secret
 * @param options.issuer - issuer claim
 * @param options.audience - audience claim
 * @param options.expiresAt - expiry as epoch seconds
 * @returns compact JWT
 */
const forge = ({
  secret = SECRET,
  issuer = "dairy-shop-api",
  audience = "dairy-shop-web",
  expiresAt = Date.now() / 1000 + 600,
} = {}) =>
  new SignJWT({ email: subject.email, name: subject.name, role: subject.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(subject.id)
    .setIssuer(issuer)
    .setAudience(audience)
    .setExpirationTime(Math.floor(expiresAt))
    .sign(new TextEncoder().encode(secret));

describe("JWT access tokens", () => {
  beforeEach(() => {
    vi.stubEnv("JWT_SECRET", SECRET);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("round-trips a customer", async () => {
    const user = await verifyAccessToken(await signAccessToken(subject));

    expect(user).toEqual({ id: subject.id, email: subject.email, name: subject.name, roles: ["isCustomer"] });
  });

  it("gives admins both roles", async () => {
    const user = await verifyAccessToken(await signAccessToken({ ...subject, role: UserRole.ADMIN }));

    expect(user?.roles).toEqual(["isAdmin", "isCustomer"]);
  });

  it("rejects a token signed with a different secret", async () => {
    expect(await verifyAccessToken(await forge({ secret: OTHER_SECRET }))).toBeNull();
  });

  it("rejects a tampered token", async () => {
    const token = await signAccessToken(subject);
    const [header, , signature] = token.split(".");
    const forgedPayload = Buffer.from(JSON.stringify({ ...subject, sub: subject.id, role: UserRole.ADMIN })).toString(
      "base64url",
    );

    expect(await verifyAccessToken(`${header}.${forgedPayload}.${signature}`)).toBeNull();
  });

  it("rejects an expired token", async () => {
    expect(await verifyAccessToken(await forge({ expiresAt: Date.now() / 1000 - 60 }))).toBeNull();
  });

  it("rejects a token for another issuer or audience", async () => {
    expect(await verifyAccessToken(await forge({ issuer: "someone-else" }))).toBeNull();
    expect(await verifyAccessToken(await forge({ audience: "another-app" }))).toBeNull();
  });

  it("rejects garbage", async () => {
    expect(await verifyAccessToken("not-a-jwt")).toBeNull();
  });

  it("fails loudly when the secret is missing or too short", async () => {
    vi.stubEnv("JWT_SECRET", "short");

    await expect(signAccessToken(subject)).rejects.toThrow(/JWT_SECRET/);
    await expect(verifyAccessToken("a.b.c")).rejects.toThrow(/JWT_SECRET/);
  });
});
