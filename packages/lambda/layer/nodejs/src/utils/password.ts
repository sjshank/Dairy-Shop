import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

const KEY_LENGTH = 64;
// OWASP-listed scrypt cost (N=2^15, r=8, p=3); maxmem sits above the ~32 MiB it needs.
const COST: ScryptOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

/**
 * Runs scrypt asynchronously so hashing never blocks the event loop.
 * @param password - plain password
 * @param salt - random salt
 * @param keyLength - derived key length in bytes
 * @param options - scrypt cost parameters
 * @returns derived key
 */
const derive = (password: string, salt: Buffer, keyLength: number, options: ScryptOptions): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, options, (error, key) => (error ? reject(error) : resolve(key)));
  });

/**
 * Hashes a password with a random salt. The result embeds its own cost parameters
 * (`scrypt$N$r$p$salt$hash`) so they can be raised later without breaking existing hashes.
 * @param password - plain password
 * @returns encoded hash
 */
export const hashPassword = async (password: string): Promise<string> => {
  const salt = randomBytes(16);
  const key = await derive(password, salt, KEY_LENGTH, COST);
  return ["scrypt", COST.N, COST.r, COST.p, salt.toString("base64"), key.toString("base64")].join("$");
};

/**
 * Checks a password against an encoded hash in constant time.
 * @param password - plain password
 * @param encoded - value produced by `hashPassword`
 * @returns true when the password matches
 */
export const verifyPassword = async (password: string, encoded: string): Promise<boolean> => {
  const [scheme, n, r, p, salt, hash] = encoded.split("$");
  if (scheme !== "scrypt" || !n || !r || !p || !salt || !hash) return false;

  const expected = Buffer.from(hash, "base64");
  const options: ScryptOptions = { N: Number(n), r: Number(r), p: Number(p), maxmem: COST.maxmem };
  const actual = await derive(password, Buffer.from(salt, "base64"), expected.length, options);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
};

let dummyHash: Promise<string> | undefined;

/**
 * Spends the same time as a real password check. Used when the email is unknown so response
 * timing does not reveal which emails are registered.
 * @param password - password supplied by the caller
 */
export const burnPasswordCheck = async (password: string): Promise<void> => {
  dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
  await verifyPassword(password, await dummyHash);
};
