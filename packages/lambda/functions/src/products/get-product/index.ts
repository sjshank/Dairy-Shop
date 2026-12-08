import {
  ProductDto,
  ProductIdPathParamDto,
  productIdPathParamDtoSchema,
  productResponseDtoSchema,
} from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { ProductService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "@dairy/lib/utils";

type GetProductEvent = DairyGatewayProxyEvent<undefined, ProductIdPathParamDto>;
type GetProductResponse = DairyGatewayProxyResponse<ProductDto>;

const middyParams: MiddyHandlerParams = {
  isPublic: true,
  validatorOptions: {
    inputPathParametersSchema: productIdPathParamDtoSchema,
    outputBodySchema: productResponseDtoSchema,
  },
};

/**
 * `GET /products/{productId}` - returns one product.
 * @param event - validated event
 * @returns product
 */
const getProduct = async (event: GetProductEvent): Promise<GetProductResponse> => {
  const { container, pathParameters } = event;
  const service = container.resolve(ProductService);

  return sendSuccess<ProductDto>(await service.getOne(pathParameters.productId));
};

export const handler = defaultMiddyHandler<GetProductEvent, GetProductResponse>(getProduct, middyParams);
