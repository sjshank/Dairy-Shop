import { EmptySuccessReturn, UserRole } from "@dairy/dal/schemas";
import {
  APIGatewayProxyEvent,
  APIGatewayProxyEventPathParameters,
  APIGatewayProxyEventQueryStringParameters,
  APIGatewayProxyResult,
} from "aws-lambda";
import { DependencyContainer } from "tsyringe";
import type { ApiResponse } from "../models/api-models.js";

/** HTTP status codes used across the API. */
export enum StatusCodes {
  SUCCESS = 200,
  CREATED = 201,
  NO_CONTENT = 204,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  CONFLICT = 409,
  ERROR = 500,
}

/** Roles understood by `resourceLevelPermissionMiddleware`. */
export type Roles = "isAdmin" | "isCustomer";

/**
 * Maps an account role to the permission roles checked by handlers. Admins can also shop.
 * @param role - account role stored on the user
 * @returns permission roles
 */
export const rolesFor = (role: UserRole): Roles[] =>
  role === UserRole.ADMIN ? ["isAdmin", "isCustomer"] : ["isCustomer"];

/** The caller, taken from the verified JWT by `userDataRetrievalMiddleware`. */
export interface RequestUser {
  id: string;
  email: string;
  name: string;
  roles: Roles[];
}

/**
 * API Gateway event after the middleware chain has run: typed body/params, DI container and user.
 * `user` is only guaranteed on protected handlers; public handlers must not read it.
 * Equivalent of LPS `LegalGatewayProxyEvent`.
 */
export interface DairyGatewayProxyEvent<
  TBody = unknown,
  TPathParameters = APIGatewayProxyEventPathParameters,
  TQueryStringParameters = APIGatewayProxyEventQueryStringParameters,
> extends Omit<APIGatewayProxyEvent, "body" | "pathParameters" | "queryStringParameters"> {
  container: DependencyContainer;
  user: RequestUser;
  body: TBody;
  pathParameters: TPathParameters;
  queryStringParameters: TQueryStringParameters;
}

/** Handler response before serialisation - `body` is still an object. */
export interface DairyGatewayProxyResponse<T = undefined> extends Omit<APIGatewayProxyResult, "body"> {
  body: ApiResponse<T> | EmptySuccessReturn;
}

const { WEB_ORIGIN = "http://localhost:3000" } = process.env;

/**
 * Builds CORS headers for a given HTTP method.
 * @param method - HTTP method
 * @returns header map
 */
const corsHeaders = (method: string): Record<string, string> => ({
  "Access-Control-Allow-Origin": WEB_ORIGIN,
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": `OPTIONS,${method}`,
});

/** CORS headers keyed by HTTP method (applied by `headerSetterMiddleware`). */
export const CORS_HEADERS: Record<string, Record<string, string>> = {
  GET: corsHeaders("GET"),
  POST: corsHeaders("POST"),
  PUT: corsHeaders("PUT"),
  PATCH: corsHeaders("PATCH"),
  DELETE: corsHeaders("DELETE"),
};
