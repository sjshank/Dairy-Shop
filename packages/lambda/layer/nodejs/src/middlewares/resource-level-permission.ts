import type middy from "@middy/core";
import { ApiError } from "../models/api-models.js";
import { StatusCodes, type Roles } from "../utils/utilities.js";
import type { DairyRequest } from "./utils.js";

/**
 * Rejects the request with 401 when no valid token was presented, and with 403 unless the caller
 * has at least one of the required roles.
 * @param requiredPermissions - roles allowed to call the handler
 * @returns middy middleware
 */
const resourceLevelPermissionMiddleware = (requiredPermissions: Roles[]): middy.MiddlewareObj => {
  const before = async (request: DairyRequest): Promise<void> => {
    const { user } = request.event;
    if (!user) throw new ApiError("Authentication required", StatusCodes.UNAUTHORIZED);

    const allowed = requiredPermissions.some((role) => user.roles.includes(role));
    if (!allowed) {
      throw new ApiError("You do not have permission to perform this action", StatusCodes.FORBIDDEN);
    }
  };

  return { before } as middy.MiddlewareObj;
};

export default resourceLevelPermissionMiddleware;
