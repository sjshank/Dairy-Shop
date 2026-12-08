import type middy from "@middy/core";
import { ApiError } from "../models/api-models.js";
import { StatusCodes } from "../utils/utilities.js";
import type { DairyRequest } from "./utils.js";

const mimePattern = /^application\/(.+\+)?json($|;.+)/;

/**
 * Parses the JSON request body and unwraps the `{ data: ... }` envelope sent by the web FetchClient,
 * leaving `event.body` as the plain payload for the validator.
 * @returns middy middleware
 */
const jsonBodyParserMiddleware = (): middy.MiddlewareObj => {
  const before = async (request: DairyRequest): Promise<void> => {
    const { headers } = request.event;
    const body = request.event.body as unknown as string | null;
    const contentType = headers?.["Content-Type"] ?? headers?.["content-type"];

    if (!contentType) throw new ApiError("Content-Type header is missing", StatusCodes.BAD_REQUEST);
    if (!mimePattern.test(contentType)) throw new ApiError("Invalid Content-Type", StatusCodes.BAD_REQUEST);
    if (!body) throw new ApiError("Request body missing", StatusCodes.BAD_REQUEST);

    let parsed: { data?: unknown } | null;
    try {
      const raw = request.event.isBase64Encoded ? Buffer.from(body, "base64").toString() : body;
      parsed = JSON.parse(raw);
    } catch {
      throw new ApiError("Invalid or malformed JSON was provided", StatusCodes.BAD_REQUEST);
    }
    if (!parsed || typeof parsed !== "object" || parsed.data === undefined) {
      throw new ApiError("Request body must be wrapped as { data: ... }", StatusCodes.BAD_REQUEST);
    }
    request.event.body = parsed.data;
  };

  return { before } as middy.MiddlewareObj;
};

export default jsonBodyParserMiddleware;
