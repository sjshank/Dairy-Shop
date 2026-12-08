import type middy from "@middy/core";
import { CORS_HEADERS } from "../utils/utilities.js";
import type { DairyRequest } from "./utils.js";

/**
 * Adds CORS headers to successful and error responses.
 * @returns middy middleware
 */
const headerSetterMiddleware = (): middy.MiddlewareObj => {
  const after = async (request: DairyRequest): Promise<void> => {
    if (request.response === undefined || request.response === null) {
      throw new Error("Response is undefined");
    }
    const method = (request.event.httpMethod ?? "").toUpperCase();
    request.response.headers = { ...request.response.headers, ...(CORS_HEADERS[method] ?? {}) };
  };

  const onError = async (request: DairyRequest): Promise<void> => {
    if (request.response === undefined || request.response === null) return;
    await after(request);
  };

  return { after, onError } as middy.MiddlewareObj;
};

export default headerSetterMiddleware;
