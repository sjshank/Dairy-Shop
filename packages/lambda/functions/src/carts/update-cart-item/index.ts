import {
  CartDto,
  CartItemPathParamDto,
  cartItemPathParamDtoSchema,
  cartResponseDtoSchema,
  PutCartItemDto,
  putCartItemDtoSchema,
} from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { CartService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "@dairy/lib/utils";

type UpdateCartItemEvent = DairyGatewayProxyEvent<PutCartItemDto, CartItemPathParamDto>;
type UpdateCartItemResponse = DairyGatewayProxyResponse<CartDto>;

const middyParams: MiddyHandlerParams = {
  requiredPermissions: ["isCustomer"],
  validatorOptions: {
    inputBodySchema: putCartItemDtoSchema,
    inputPathParametersSchema: cartItemPathParamDtoSchema,
    outputBodySchema: cartResponseDtoSchema,
  },
};

/**
 * `PUT /carts/{cartId}/items/{productId}` - sets the quantity of a cart line.
 * @param event - validated event
 * @returns updated cart
 */
const updateCartItem = async (event: UpdateCartItemEvent): Promise<UpdateCartItemResponse> => {
  const { container, body, pathParameters, user } = event;
  const service = container.resolve(CartService);

  return sendSuccess<CartDto>(await service.updateItem(user.id, pathParameters.cartId, pathParameters.productId, body));
};

export const handler = defaultMiddyHandler<UpdateCartItemEvent, UpdateCartItemResponse>(updateCartItem, middyParams);
