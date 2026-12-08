import { UserDto, userResponseDtoSchema } from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { AuthService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "@dairy/lib/utils";

type MeEvent = DairyGatewayProxyEvent;
type MeResponse = DairyGatewayProxyResponse<UserDto>;

const middyParams: MiddyHandlerParams = {
  // Every account has `isCustomer`, so this means "any signed-in user".
  requiredPermissions: ["isCustomer"],
  validatorOptions: {
    outputBodySchema: userResponseDtoSchema,
  },
};

/**
 * `GET /auth/me` - returns the signed-in user; the web app uses it to validate a stored token.
 * @param event - event
 * @returns current user (401 if the token is invalid or the account was deleted)
 */
const me = async (event: MeEvent): Promise<MeResponse> => {
  const { container, user } = event;
  const service = container.resolve(AuthService);

  return sendSuccess<UserDto>(await service.getProfile(user.id));
};

export const handler = defaultMiddyHandler<MeEvent, MeResponse>(me, middyParams);
