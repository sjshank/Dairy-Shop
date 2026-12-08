import { AuthDto, authResponseDtoSchema, PostLoginDto, postLoginDtoSchema } from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { AuthService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "@dairy/lib/utils";

type LoginEvent = DairyGatewayProxyEvent<PostLoginDto>;
type LoginResponse = DairyGatewayProxyResponse<AuthDto>;

const middyParams: MiddyHandlerParams = {
  isPublic: true,
  validatorOptions: {
    inputBodySchema: postLoginDtoSchema,
    outputBodySchema: authResponseDtoSchema,
  },
};

/**
 * `POST /auth/login` - checks email and password and returns a signed JWT.
 * @param event - validated event
 * @returns JWT and user (401 on bad credentials)
 */
const login = async (event: LoginEvent): Promise<LoginResponse> => {
  const { container, body } = event;
  const service = container.resolve(AuthService);

  return sendSuccess<AuthDto>(await service.login(body));
};

export const handler = defaultMiddyHandler<LoginEvent, LoginResponse>(login, middyParams);
