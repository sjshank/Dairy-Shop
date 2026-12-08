/** Account role as returned by the API. Only used to show or hide UI; the server enforces access. */
export type UserRole = "ADMIN" | "CUSTOMER";

/** The signed-in user. */
export interface UserModel {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

/** Returned by register and login. */
export interface AuthModel {
  token: string;
  user: UserModel;
}

/** Payload for `POST /auth/login`. */
export interface LoginModel {
  email: string;
  password: string;
}

/** Payload for `POST /auth/register`. */
export interface RegisterModel {
  name: string;
  email: string;
  password: string;
}
