import { OrderDto, OrderIdPathParamDto, orderIdPathParamDtoSchema, orderResponseDtoSchema } from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { OrderService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "@dairy/lib/utils";

type GetOrderEvent = DairyGatewayProxyEvent<undefined, OrderIdPathParamDto>;
type GetOrderResponse = DairyGatewayProxyResponse<OrderDto>;

const middyParams: MiddyHandlerParams = {
  requiredPermissions: ["isCustomer"],
  validatorOptions: {
    inputPathParametersSchema: orderIdPathParamDtoSchema,
    outputBodySchema: orderResponseDtoSchema,
  },
};

/**
 * `GET /orders/{orderId}` - returns one order with its lines.
 * @param event - validated event
 * @returns order
 */
const getOrder = async (event: GetOrderEvent): Promise<GetOrderResponse> => {
  const { container, pathParameters, user } = event;
  const service = container.resolve(OrderService);

  return sendSuccess<OrderDto>(await service.getOne(user.id, pathParameters.orderId));
};

export const handler = defaultMiddyHandler<GetOrderEvent, GetOrderResponse>(getOrder, middyParams);
