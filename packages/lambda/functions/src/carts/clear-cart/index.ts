import { CartDto, CartIdPathParamDto, cartIdPathParamDtoSchema, cartResponseDtoSchema } from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { CartService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "@dairy/lib/utils";

type ClearCartEvent = DairyGatewayProxyEvent<undefined, CartIdPathParamDto>;
type ClearCartResponse = DairyGatewayProxyResponse<CartDto>;

const middyParams: MiddyHandlerParams = {
  requiredPermissions: ["isCustomer"],
  validatorOptions: {
    inputPathParametersSchema: cartIdPathParamDtoSchema,
    outputBodySchema: cartResponseDtoSchema,
  },
};

/**
 * `DELETE /carts/{cartId}/items` - empties the cart.
 * @param event - validated event
 * @returns emptied cart
 */
const clearCart = async (event: ClearCartEvent): Promise<ClearCartResponse> => {
  const { container, pathParameters, user } = event;
  const service = container.resolve(CartService);

  return sendSuccess<CartDto>(await service.clear(user.id, pathParameters.cartId));
};

export const handler = defaultMiddyHandler<ClearCartEvent, ClearCartResponse>(clearCart, middyParams);
