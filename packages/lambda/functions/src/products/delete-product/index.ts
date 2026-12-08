import {
  EmptySuccessReturn,
  emptySuccessReturnSchema,
  ProductIdPathParamDto,
  productIdPathParamDtoSchema,
} from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { ProductService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "@dairy/lib/utils";

type DeleteProductEvent = DairyGatewayProxyEvent<undefined, ProductIdPathParamDto>;
type DeleteProductResponse = DairyGatewayProxyResponse<EmptySuccessReturn>;

const middyParams: MiddyHandlerParams = {
  requiredPermissions: ["isAdmin"],
  validatorOptions: {
    inputPathParametersSchema: productIdPathParamDtoSchema,
    outputBodySchema: emptySuccessReturnSchema,
  },
};

/**
 * `DELETE /products/{productId}` - deletes a product.
 * @param event - validated event
 * @returns `{ success: true }`
 */
const deleteProduct = async (event: DeleteProductEvent): Promise<DeleteProductResponse> => {
  const { container, pathParameters } = event;
  const service = container.resolve(ProductService);

  await service.delete(pathParameters.productId);
  return sendSuccess<EmptySuccessReturn>();
};

export const handler = defaultMiddyHandler<DeleteProductEvent, DeleteProductResponse>(deleteProduct, middyParams);
