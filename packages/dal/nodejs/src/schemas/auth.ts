import { z } from "zod";
import { createBaseResponseSchema } from "./base.js";
import { UserRole } from "./enums.js";

/** Emails are trimmed and lower-cased before validation so lookups are case-insensitive. */
const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));

/** Body accepted by `POST /auth/register`. New accounts are always customers. */
export const postRegisterDtoSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: emailSchema,
  // The upper bound keeps password hashing cheap to bound for an unauthenticated endpoint.
  password: z.string().min(8).max(128),
});

/** Body accepted by `POST /auth/login`. */
export const postLoginDtoSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

/** The signed-in user as returned by the API. */
export const userDtoSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  name: z.string(),
  role: z.enum(UserRole),
});

/** Returned by register and login: a signed JWT plus the user it belongs to. */
export const authDtoSchema = z.object({
  token: z.string(),
  user: userDtoSchema,
});

export const authResponseDtoSchema = createBaseResponseSchema(authDtoSchema);
export const userResponseDtoSchema = createBaseResponseSchema(userDtoSchema);

export type PostRegisterDto = z.infer<typeof postRegisterDtoSchema>;
export type PostLoginDto = z.infer<typeof postLoginDtoSchema>;
export type UserDto = z.infer<typeof userDtoSchema>;
export type AuthDto = z.infer<typeof authDtoSchema>;
