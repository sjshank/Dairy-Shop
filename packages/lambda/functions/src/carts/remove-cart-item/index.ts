import { CartDto, CartItemPathParamDto, cartItemPathParamDtoSchema, cartResponseDtoSchema } from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { CartService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "@dairy/lib/utils";

type RemoveCartItemEvent = DairyGatewayProxyEvent<undefined, CartItemPathParamDto>;
type RemoveCartItemResponse = DairyGatewayProxyResponse<CartDto>;

const middyParams: MiddyHandlerParams = {
  requiredPermissions: ["isCustomer"],
  validatorOptions: {
    inputPathParametersSchema: cartItemPathParamDtoSchema,
    outputBodySchema: cartResponseDtoSchema,
  },
};

/**
 * `DELETE /carts/{cartId}/items/{productId}` - removes a product from the cart.
 * @param event - validated event
 * @returns updated cart
 */
const removeCartItem = async (event: RemoveCartItemEvent): Promise<RemoveCartItemResponse> => {
  const { container, pathParameters, user } = event;
  const service = container.resolve(CartService);

  return sendSuccess<CartDto>(await service.removeItem(user.id, pathParameters.cartId, pathParameters.productId));
};

export const handler = defaultMiddyHandler<RemoveCartItemEvent, RemoveCartItemResponse>(removeCartItem, middyParams);
