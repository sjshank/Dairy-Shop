import { CartDto, cartResponseDtoSchema } from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { CartService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse, StatusCodes } from "@dairy/lib/utils";

type CreateCartEvent = DairyGatewayProxyEvent;
type CreateCartResponse = DairyGatewayProxyResponse<CartDto>;

const middyParams: MiddyHandlerParams = {
  requiredPermissions: ["isCustomer"],
  validatorOptions: {
    outputBodySchema: cartResponseDtoSchema,
  },
};

/**
 * `POST /carts` - creates an empty cart. The web app stores the returned id.
 * @param event - event
 * @returns new cart (201)
 */
const createCart = async (event: CreateCartEvent): Promise<CreateCartResponse> => {
  const service = event.container.resolve(CartService);

  return sendSuccess<CartDto>(await service.create(event.user.id), StatusCodes.CREATED);
};

export const handler = defaultMiddyHandler<CreateCartEvent, CreateCartResponse>(createCart, middyParams);
