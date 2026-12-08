import type middy from "@middy/core";
import { ApiError, sendNewFailure } from "../models/api-models.js";
import { ErrorMapper } from "../utils/error-mapper.js";
import { StatusCodes } from "../utils/utilities.js";
import type { DairyRequest } from "./utils.js";

/**
 * Converts any thrown error into the standard `{ success: false, error }` response.
 * Known DB errors are mapped by `ErrorMapper`; `ApiError`s keep their status; everything else is a 500
 * with a generic message (internal details are only logged, never returned).
 * @returns middy middleware
 */
const httpErrorHandlerMiddleware = (): middy.MiddlewareObj => {
  const onError = async (request: DairyRequest): Promise<void> => {
    const { error } = request;
    const readable = ErrorMapper.getReadableError(error);

    if (readable) {
      request.response = sendNewFailure(readable.statusCode, readable.message);
    } else if (error instanceof ApiError) {
      request.response = sendNewFailure(error.statusCode, error.message, error.errorDetails);
    } else {
      request.response = sendNewFailure(StatusCodes.ERROR, "Internal server error");
    }

    const level = request.response.statusCode >= 500 ? "error" : "warn";
    console[level](
      JSON.stringify({
        level,
        msg: "lambda handler error",
        path: request.event.path,
        method: request.event.httpMethod,
        statusCode: request.response.statusCode,
        error: error instanceof Error ? { name: error.name, message: error.message } : String(error),
      }),
    );
  };

  return { onError } as middy.MiddlewareObj;
};

export default httpErrorHandlerMiddleware;
