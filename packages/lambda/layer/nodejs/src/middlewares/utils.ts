import type middy from "@middy/core";
import type { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "../utils/utilities.js";

/** Middy request type shared by every middleware in the chain. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DairyRequest = middy.Request<DairyGatewayProxyEvent, DairyGatewayProxyResponse<any>>;

/**
 * Serialises the response body to JSON (API Gateway expects a string body).
 * @param response - response with an object body
 * @param response.body - body to serialise
 * @returns JSON string
 */
export const defaultSerializer = ({ body }: { body: unknown }): string => JSON.stringify(body);

/**
 * Ensures the response has `statusCode`, `headers` and `body` so later middlewares can rely on them.
 * @param request - middy request
 */
export const normalizeHttpResponse = (request: DairyRequest): void => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let response: any = request.response;
  if (response === undefined || response === null) {
    response = {};
  } else if (response.statusCode === undefined && response.body === undefined && response.headers === undefined) {
    response = { statusCode: 200, body: response };
  }
  response.statusCode ??= 500;
  response.headers ??= {};
  request.response = response;
};
