import {
  ProductDto,
  ProductIdPathParamDto,
  productIdPathParamDtoSchema,
  productResponseDtoSchema,
  PutProductDto,
  putProductDtoSchema,
} from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { ProductService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "@dairy/lib/utils";

type PutProductEvent = DairyGatewayProxyEvent<PutProductDto, ProductIdPathParamDto>;
type PutProductResponse = DairyGatewayProxyResponse<ProductDto>;

const middyParams: MiddyHandlerParams = {
  requiredPermissions: ["isAdmin"],
  validatorOptions: {
    inputBodySchema: putProductDtoSchema,
    inputPathParametersSchema: productIdPathParamDtoSchema,
    outputBodySchema: productResponseDtoSchema,
  },
};

/**
 * `PUT /products/{productId}` - replaces a product's editable fields.
 * @param event - validated event
 * @returns updated product
 */
const updateProduct = async (event: PutProductEvent): Promise<PutProductResponse> => {
  const { container, body, pathParameters } = event;
  const service = container.resolve(ProductService);

  return sendSuccess<ProductDto>(await service.update(pathParameters.productId, body));
};

export const handler = defaultMiddyHandler<PutProductEvent, PutProductResponse>(updateProduct, middyParams);
