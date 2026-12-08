import { StatusCodes, type DairyGatewayProxyResponse } from "../utils/utilities.js";

/** Error that carries an HTTP status code; converted to a JSON failure by `httpErrorHandlerMiddleware`. */
export class ApiError extends Error {
  public name = "ApiError";

  /**
   * @param message - client-facing message
   * @param statusCode - HTTP status code
   * @param errorDetails - optional structured details (e.g. Zod issues)
   */
  public constructor(
    message: string,
    public statusCode: StatusCodes,
    public errorDetails?: unknown,
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Standard API envelope used for every response. */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  errorDetails?: unknown;
}

/**
 * Builds a successful response `{ success: true, data }`.
 * @param payload - response data (omit for `{ success: true }`)
 * @param statusCode - HTTP status (defaults to 200)
 * @returns handler response
 */
export const sendSuccess = <T>(payload?: T, statusCode: StatusCodes = StatusCodes.SUCCESS): DairyGatewayProxyResponse<T> => ({
  statusCode,
  body: payload === undefined ? { success: true } : { success: true, data: payload },
});

/**
 * Builds a failure response `{ success: false, error, errorDetails }`.
 * @param statusCode - HTTP status
 * @param errorMessage - client-facing message
 * @param errorDetails - optional structured details
 * @returns handler response
 */
export const sendNewFailure = <T = never>(
  statusCode: StatusCodes,
  errorMessage: string,
  errorDetails?: unknown,
): DairyGatewayProxyResponse<T> => ({
  statusCode,
  body: { success: false, error: errorMessage, ...(errorDetails === undefined ? {} : { errorDetails }) },
});
