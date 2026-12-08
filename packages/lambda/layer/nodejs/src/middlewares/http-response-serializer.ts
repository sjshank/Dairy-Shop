import type middy from "@middy/core";
import { defaultSerializer, normalizeHttpResponse, type DairyRequest } from "./utils.js";

/**
 * Normalises the response and serialises `body` to a JSON string.
 * @param serializer - body serialiser (defaults to JSON.stringify)
 * @returns middy middleware
 */
const httpResponseSerializerMiddleware = (serializer = defaultSerializer): middy.MiddlewareObj => {
  const after = async (request: DairyRequest): Promise<void> => {
    normalizeHttpResponse(request);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (request.response as any).body = serializer(request.response!);
  };

  const onError = async (request: DairyRequest): Promise<void> => {
    if (request.response === undefined) return;
    await after(request);
  };

  return { after, onError } as middy.MiddlewareObj;
};

export default httpResponseSerializerMiddleware;
