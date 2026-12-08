import { CartDto, CartIdPathParamDto, cartIdPathParamDtoSchema, cartResponseDtoSchema } from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { CartService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "@dairy/lib/utils";

type GetCartEvent = DairyGatewayProxyEvent<undefined, CartIdPathParamDto>;
type GetCartResponse = DairyGatewayProxyResponse<CartDto>;

const middyParams: MiddyHandlerParams = {
  requiredPermissions: ["isCustomer"],
  validatorOptions: {
    inputPathParametersSchema: cartIdPathParamDtoSchema,
    outputBodySchema: cartResponseDtoSchema,
  },
};

/**
 * `GET /carts/{cartId}` - returns the cart with live prices and totals.
 * @param event - validated event
 * @returns cart
 */
const getCart = async (event: GetCartEvent): Promise<GetCartResponse> => {
  const { container, pathParameters, user } = event;
  const service = container.resolve(CartService);

  return sendSuccess<CartDto>(await service.getOne(user.id, pathParameters.cartId));
};

export const handler = defaultMiddyHandler<GetCartEvent, GetCartResponse>(getCart, middyParams);
