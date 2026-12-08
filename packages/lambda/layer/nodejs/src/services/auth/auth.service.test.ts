import { UserRole } from "@dairy/dal/schemas";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type UserRepository from "../../repositories/user.repository.js";
import { verifyAccessToken } from "../../utils/jwt.js";
import { hashPassword } from "../../utils/password.js";
import AuthService from "./auth.service.js";

const ID = "11111111-1111-4111-8111-111111111111";

interface UserFields {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  passwordHash: string;
}

/**
 * Builds a user entity stand-in with the `toDto` the service relies on.
 * @param fields - entity fields
 * @returns user-like object
 */
const makeUser = (fields: Partial<UserFields>) => {
  const user = { id: ID, email: "", name: "", role: UserRole.CUSTOMER, passwordHash: "", ...fields };
  return { ...user, toDto: () => ({ id: user.id, email: user.email, name: user.name, role: user.role }) };
};

describe("AuthService", () => {
  let users: Record<string, ReturnType<typeof vi.fn>>;
  let service: AuthService;

  beforeEach(() => {
    vi.stubEnv("JWT_SECRET", "0123456789abcdef0123456789abcdef");
    users = { getOneBy: vi.fn(), create: vi.fn(), findByEmailWithPassword: vi.fn() };
    users.create!.mockImplementation(async (data: Partial<UserFields>) => makeUser(data));
    service = new AuthService(users as unknown as UserRepository);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("registers a customer, hashes the password and returns a usable token", async () => {
    users.getOneBy!.mockResolvedValue(null);

    const { token, user } = await service.register({ name: "Ann", email: "ann@example.com", password: "s3cret-pass" });

    const stored = users.create!.mock.calls[0]![0] as { passwordHash: string; role: UserRole };
    expect(stored.role).toBe(UserRole.CUSTOMER);
    expect(stored.passwordHash).not.toContain("s3cret-pass");
    expect(user).toEqual({ id: ID, email: "ann@example.com", name: "Ann", role: UserRole.CUSTOMER });
    expect(await verifyAccessToken(token)).toMatchObject({ id: ID, roles: ["isCustomer"] });
  });

  it("rejects a duplicate email with 409", async () => {
    users.getOneBy!.mockResolvedValue(makeUser({ email: "ann@example.com" }));

    await expect(
      service.register({ name: "Ann", email: "ann@example.com", password: "s3cret-pass" }),
    ).rejects.toMatchObject({
      statusCode: 409,
    });
    expect(users.create).not.toHaveBeenCalled();
  });

  it("logs in with the right password", async () => {
    users.findByEmailWithPassword!.mockResolvedValue(
      makeUser({ email: "ann@example.com", name: "Ann", passwordHash: await hashPassword("s3cret-pass") }),
    );

    const { token, user } = await service.login({ email: "ann@example.com", password: "s3cret-pass" });

    expect(user.email).toBe("ann@example.com");
    expect(await verifyAccessToken(token)).not.toBeNull();
  });

  it("gives the same 401 for a wrong password and an unknown email", async () => {
    users.findByEmailWithPassword!.mockResolvedValueOnce(
      makeUser({ email: "ann@example.com", passwordHash: await hashPassword("s3cret-pass") }),
    );
    const wrongPassword = await service
      .login({ email: "ann@example.com", password: "nope-nope" })
      .catch((error) => error);

    users.findByEmailWithPassword!.mockResolvedValueOnce(null);
    const unknownEmail = await service
      .login({ email: "ghost@example.com", password: "nope-nope" })
      .catch((error) => error);

    expect(wrongPassword).toMatchObject({ statusCode: 401, message: "Invalid email or password" });
    expect(unknownEmail).toMatchObject({ statusCode: 401, message: wrongPassword.message });
  });

  it("answers 401 for the profile of a deleted account", async () => {
    users.getOneBy!.mockResolvedValue(null);

    await expect(service.getProfile(ID)).rejects.toMatchObject({ statusCode: 401 });
  });
});
