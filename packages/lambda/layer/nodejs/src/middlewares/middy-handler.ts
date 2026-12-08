import middy, { type MiddlewareObj, type MiddyfiedHandler } from "@middy/core";
import type { Roles } from "../utils/utilities.js";
import headerSetterMiddleware from "./header-setter.js";
import httpErrorHandlerMiddleware from "./http-error-handler.js";
import httpEventNormalizerMiddleware from "./http-event-normalizer.js";
import httpResponseSerializerMiddleware from "./http-response-serializer.js";
import diInitializerMiddleware from "./init-di.js";
import jsonBodyParserMiddleware from "./json-parser.js";
import resourceLevelPermissionMiddleware from "./resource-level-permission.js";
import userDataRetrievalMiddleware from "./user-data-retrieval.js";
import validatorMiddleware, { type ValidatorOptions } from "./validator.js";

/**
 * Options every handler passes to `defaultMiddyHandler`. A handler is either protected (callers
 * need one of `requiredPermissions`) or explicitly `isPublic`, so leaving permissions out can never
 * silently open an endpoint.
 */
export type MiddyHandlerParams = { validatorOptions: ValidatorOptions } & (
  { requiredPermissions: Roles[]; isPublic?: false } | { isPublic: true; requiredPermissions?: never }
);

/**
 * Builds the ordered middleware chain. Middy runs `before` hooks top-down and
 * `after`/`onError` hooks bottom-up, so the error handler (last) is the first to see errors.
 * @param params - handler params
 * @returns middleware list
 */
const buildMiddlewareArray = (params: MiddyHandlerParams): MiddlewareObj[] =>
  [
    diInitializerMiddleware(),
    userDataRetrievalMiddleware(),
    params.isPublic ? null : resourceLevelPermissionMiddleware(params.requiredPermissions),
    httpEventNormalizerMiddleware(),
    params.validatorOptions.inputBodySchema ? jsonBodyParserMiddleware() : null,
    headerSetterMiddleware(),
    httpResponseSerializerMiddleware(),
    validatorMiddleware(params.validatorOptions),
    httpErrorHandlerMiddleware(),
  ].filter((middleware): middleware is MiddlewareObj => middleware !== null);

/**
 * Wraps a business handler with the standard Middy middleware chain (DI, JWT authentication,
 * permissions, body parsing, validation, CORS, serialisation and error handling).
 * @param lambda - business handler receiving the typed event
 * @param params - permissions (or `isPublic`) + validation schemas
 * @returns Lambda-compatible handler
 */
export const defaultMiddyHandler = <REQ, RESP>(
  lambda: (event: REQ) => Promise<RESP>,
  params: MiddyHandlerParams,
): MiddyfiedHandler<REQ, RESP> => middy<REQ, RESP>().use(buildMiddlewareArray(params)).handler(lambda);
