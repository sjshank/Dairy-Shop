import {
  ProductDto,
  ProductQueryParamDto,
  productQueryParamSchema,
  productsResponseDtoSchema,
} from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { ProductService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse } from "@dairy/lib/utils";

type GetProductsEvent = DairyGatewayProxyEvent<undefined, undefined, ProductQueryParamDto>;
type GetProductsResponse = DairyGatewayProxyResponse<ProductDto[]>;

const middyParams: MiddyHandlerParams = {
  isPublic: true,
  validatorOptions: {
    inputQueryStringParametersSchema: productQueryParamSchema,
    outputBodySchema: productsResponseDtoSchema,
  },
};

/**
 * `GET /products?search=&category=` - lists catalogue products.
 * @param event - validated event
 * @returns products
 */
const getProducts = async (event: GetProductsEvent): Promise<GetProductsResponse> => {
  const { container, queryStringParameters } = event;
  const service = container.resolve(ProductService);

  return sendSuccess<ProductDto[]>(await service.search(queryStringParameters));
};

export const handler = defaultMiddyHandler<GetProductsEvent, GetProductsResponse>(getProducts, middyParams);
