import { PostProductDto, postProductDtoSchema, ProductDto, productResponseDtoSchema } from "@dairy/dal/schemas";
import { defaultMiddyHandler, MiddyHandlerParams } from "@dairy/lib/middlewares";
import { sendSuccess } from "@dairy/lib/models";
import { ProductService } from "@dairy/lib/services";
import { DairyGatewayProxyEvent, DairyGatewayProxyResponse, StatusCodes } from "@dairy/lib/utils";

type PostProductEvent = DairyGatewayProxyEvent<PostProductDto>;
type PostProductResponse = DairyGatewayProxyResponse<ProductDto>;

const middyParams: MiddyHandlerParams = {
  requiredPermissions: ["isAdmin"],
  validatorOptions: {
    inputBodySchema: postProductDtoSchema,
    outputBodySchema: productResponseDtoSchema,
  },
};

/**
 * `POST /products` - creates a product.
 * @param event - validated event
 * @returns created product (201)
 */
const createProduct = async (event: PostProductEvent): Promise<PostProductResponse> => {
  const { container, body } = event;
  const service = container.resolve(ProductService);

  return sendSuccess<ProductDto>(await service.create(body), StatusCodes.CREATED);
};

export const handler = defaultMiddyHandler<PostProductEvent, PostProductResponse>(createProduct, middyParams);
