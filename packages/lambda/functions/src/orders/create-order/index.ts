import { OrderDto, orderResponseDtoSchema, PostOrderDto, postOrderDtoSchema } from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { OrderService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse, StatusCodes } from "@dairy/lib/utils";

type CreateOrderEvent = DairyGatewayProxyEvent<PostOrderDto>;
type CreateOrderResponse = DairyGatewayProxyResponse<OrderDto>;

const middyParams: MiddyHandlerParams = {
  requiredPermissions: ["isCustomer"],
  validatorOptions: {
    inputBodySchema: postOrderDtoSchema,
    outputBodySchema: orderResponseDtoSchema,
  },
};

/**
 * `POST /orders` - submits the cart as an order (transactional checkout).
 * @param event - validated event
 * @returns placed order (201)
 */
const createOrder = async (event: CreateOrderEvent): Promise<CreateOrderResponse> => {
  const { container, body, user } = event;
  const service = container.resolve(OrderService);

  return sendSuccess<OrderDto>(await service.placeOrder(user.id, body), StatusCodes.CREATED);
};

export const handler = defaultMiddyHandler<CreateOrderEvent, CreateOrderResponse>(createOrder, middyParams);
