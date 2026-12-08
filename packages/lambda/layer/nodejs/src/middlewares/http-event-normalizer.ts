import type middy from "@middy/core";
import type { DairyRequest } from "./utils.js";

/**
 * Guarantees `pathParameters` and `queryStringParameters` are objects (API Gateway sends `null`).
 * @returns middy middleware
 */
const httpEventNormalizerMiddleware = (): middy.MiddlewareObj => {
  const before = async (request: DairyRequest): Promise<void> => {
    const { event } = request;
    event.pathParameters ??= {};
    event.queryStringParameters ??= {};
  };

  return { before } as middy.MiddlewareObj;
};

export default httpEventNormalizerMiddleware;
