import { EntityNotFoundError, QueryFailedError } from "typeorm";
import { StatusCodes } from "./utilities.js";

/** A database/ORM error translated into something safe to return to the client. */
export interface ReadableError {
  statusCode: StatusCodes;
  message: string;
}

/** PostgreSQL SQLSTATE codes we translate. */
const PG_ERRORS: Record<string, ReadableError> = {
  "23505": { statusCode: StatusCodes.CONFLICT, message: "A record with the same unique value already exists" },
  "23503": { statusCode: StatusCodes.CONFLICT, message: "The record is referenced by or references a missing record" },
  "23514": { statusCode: StatusCodes.CONFLICT, message: "The change violates a data constraint" },
  "22P02": { statusCode: StatusCodes.BAD_REQUEST, message: "Invalid input value" },
};

/** Maps low-level errors (TypeORM / pg) to HTTP friendly errors. Mirrors LPS `ErrorMapper`. */
export class ErrorMapper {
  /**
   * Translates a known error, or returns `undefined` when the error should be treated as a 500.
   * @param error - thrown error
   * @returns readable error or undefined
   */
  public static getReadableError(error: unknown): ReadableError | undefined {
    if (error instanceof EntityNotFoundError) {
      return { statusCode: StatusCodes.NOT_FOUND, message: "Resource not found" };
    }
    if (error instanceof QueryFailedError) {
      const code = (error.driverError as { code?: string } | undefined)?.code;
      return code ? PG_ERRORS[code] : undefined;
    }
    return undefined;
  }
}
