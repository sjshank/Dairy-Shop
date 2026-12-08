import type middy from "@middy/core";
import { z } from "zod";
import { ApiError } from "../models/api-models.js";
import { StatusCodes } from "../utils/utilities.js";
import type { DairyRequest } from "./utils.js";

/** Schemas validated by `validatorMiddleware`. All are optional. */
export interface ValidatorOptions {
  inputBodySchema?: z.ZodTypeAny;
  inputPathParametersSchema?: z.ZodTypeAny;
  inputQueryStringParametersSchema?: z.ZodTypeAny;
  outputBodySchema?: z.ZodTypeAny;
}

/**
 * Validates (and coerces) the request with Zod before the handler, and the response body after it.
 * Input failures return 400 with the Zod issues in `errorDetails`; output failures return 500.
 * @param config - schemas to apply
 * @returns middy middleware
 */
const validatorMiddleware = (config: ValidatorOptions): middy.MiddlewareObj => {
  const before = async (request: DairyRequest): Promise<void> => {
    const { event } = request;
    const fail = (error: z.ZodError): never => {
      throw new ApiError("Input Validation Error", StatusCodes.BAD_REQUEST, z.flattenError(error));
    };

    if (config.inputBodySchema) {
      const result = config.inputBodySchema.safeParse(event.body);
      if (!result.success) fail(result.error);
      event.body = result.data;
    }
    if (config.inputPathParametersSchema) {
      const result = config.inputPathParametersSchema.safeParse(event.pathParameters);
      if (!result.success) fail(result.error);
      event.pathParameters = result.data as typeof event.pathParameters;
    }
    if (config.inputQueryStringParametersSchema) {
      const result = config.inputQueryStringParametersSchema.safeParse(event.queryStringParameters);
      if (!result.success) fail(result.error);
      event.queryStringParameters = result.data as typeof event.queryStringParameters;
    }
  };

  const after = async (request: DairyRequest): Promise<void> => {
    if (!config.outputBodySchema) return;
    const result = config.outputBodySchema.safeParse(request.response?.body);
    if (!result.success) {
      console.error(JSON.stringify({ level: "error", msg: "Output Validation Error", issues: result.error.issues }));
      throw new ApiError("Output Validation Error", StatusCodes.ERROR);
    }
  };

  return { before, after } as middy.MiddlewareObj;
};

export default validatorMiddleware;
