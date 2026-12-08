import { AuthDto, authResponseDtoSchema, PostRegisterDto, postRegisterDtoSchema } from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { AuthService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse, StatusCodes } from "@dairy/lib/utils";

type RegisterEvent = DairyGatewayProxyEvent<PostRegisterDto>;
type RegisterResponse = DairyGatewayProxyResponse<AuthDto>;

const middyParams: MiddyHandlerParams = {
  isPublic: true,
  validatorOptions: {
    inputBodySchema: postRegisterDtoSchema,
    outputBodySchema: authResponseDtoSchema,
  },
};

/**
 * `POST /auth/register` - creates a customer account and signs the user in.
 * @param event - validated event
 * @returns JWT and user (201)
 */
const register = async (event: RegisterEvent): Promise<RegisterResponse> => {
  const { container, body } = event;
  const service = container.resolve(AuthService);

  return sendSuccess<AuthDto>(await service.register(body), StatusCodes.CREATED);
};

export const handler = defaultMiddyHandler<RegisterEvent, RegisterResponse>(register, middyParams);
