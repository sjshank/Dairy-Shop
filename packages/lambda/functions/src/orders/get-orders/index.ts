import { OrderDto, ordersResponseDtoSchema } from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { OrderService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "@dairy/lib/utils";

type GetOrdersEvent = DairyGatewayProxyEvent;
type GetOrdersResponse = DairyGatewayProxyResponse<OrderDto[]>;

const middyParams: MiddyHandlerParams = {
  requiredPermissions: ["isCustomer"],
  validatorOptions: {
    outputBodySchema: ordersResponseDtoSchema,
  },
};

/**
 * `GET /orders` - lists orders, newest first.
 * @param event - event
 * @returns orders
 */
const getOrders = async (event: GetOrdersEvent): Promise<GetOrdersResponse> => {
  const service = event.container.resolve(OrderService);

  return sendSuccess<OrderDto[]>(await service.getAll(event.user.id));
};

export const handler = defaultMiddyHandler<GetOrdersEvent, GetOrdersResponse>(getOrders, middyParams);
