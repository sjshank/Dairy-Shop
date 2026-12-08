import {
  CartDto,
  CartIdPathParamDto,
  cartIdPathParamDtoSchema,
  cartResponseDtoSchema,
  PostCartItemDto,
  postCartItemDtoSchema,
} from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { CartService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "@dairy/lib/utils";

type AddCartItemEvent = DairyGatewayProxyEvent<PostCartItemDto, CartIdPathParamDto>;
type AddCartItemResponse = DairyGatewayProxyResponse<CartDto>;

const middyParams: MiddyHandlerParams = {
  requiredPermissions: ["isCustomer"],
  validatorOptions: {
    inputBodySchema: postCartItemDtoSchema,
    inputPathParametersSchema: cartIdPathParamDtoSchema,
    outputBodySchema: cartResponseDtoSchema,
  },
};

/**
 * `POST /carts/{cartId}/items` - adds units of a product (merges with an existing line).
 * @param event - validated event
 * @returns updated cart
 */
const addCartItem = async (event: AddCartItemEvent): Promise<AddCartItemResponse> => {
  const { container, body, pathParameters, user } = event;
  const service = container.resolve(CartService);

  return sendSuccess<CartDto>(await service.addItem(user.id, pathParameters.cartId, body));
};

export const handler = defaultMiddyHandler<AddCartItemEvent, AddCartItemResponse>(addCartItem, middyParams);
