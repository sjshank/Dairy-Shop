import { UserRole } from "@dairy/dal/schemas";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signAccessToken } from "../utils/jwt.js";
import resourceLevelPermissionMiddleware from "./resource-level-permission.js";
import userDataRetrievalMiddleware from "./user-data-retrieval.js";

const SUBJECT = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "ann@example.com",
  name: "Ann",
  role: UserRole.CUSTOMER,
};

type Event = { headers?: Record<string, string>; user?: unknown };

/**
 * Runs a middleware's `before` hook against a bare event.
 * @param middleware - middleware under test
 * @param event - event to mutate
 */
const runBefore = async (middleware: { before?: unknown }, event: Event): Promise<void> => {
  await (middleware.before as (request: { event: Event }) => Promise<void>)({ event });
};

describe("userDataRetrievalMiddleware", () => {
  beforeEach(() => {
    vi.stubEnv("JWT_SECRET", "0123456789abcdef0123456789abcdef");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("attaches the caller from a valid bearer token, whatever the header casing", async () => {
    const token = await signAccessToken(SUBJECT);

    for (const name of ["authorization", "Authorization"]) {
      const event: Event = { headers: { [name]: `Bearer ${token}` } };
      await runBefore(userDataRetrievalMiddleware(), event);
      expect(event.user).toMatchObject({ id: SUBJECT.id, roles: ["isCustomer"] });
    }
  });

  it("leaves the caller unset for a missing, malformed or invalid token", async () => {
    const cases: Record<string, string>[] = [{}, { authorization: "Basic abc" }, { authorization: "Bearer not-a-jwt" }];
    for (const headers of cases) {
      const event: Event = { headers };
      await runBefore(userDataRetrievalMiddleware(), event);
      expect(event.user).toBeUndefined();
    }
  });
});

describe("resourceLevelPermissionMiddleware", () => {
  it("answers 401 when nobody is signed in", async () => {
    await expect(runBefore(resourceLevelPermissionMiddleware(["isCustomer"]), {})).rejects.toMatchObject({
      statusCode: 401,
    });
  });

  it("answers 403 when the caller lacks the role", async () => {
    const event: Event = { user: { roles: ["isCustomer"] } };

    await expect(runBefore(resourceLevelPermissionMiddleware(["isAdmin"]), event)).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it("lets a caller through when they hold any required role", async () => {
    const event: Event = { user: { roles: ["isAdmin", "isCustomer"] } };

    await expect(runBefore(resourceLevelPermissionMiddleware(["isAdmin"]), event)).resolves.toBeUndefined();
  });
});
