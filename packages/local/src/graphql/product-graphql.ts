import "reflect-metadata";
import { productIdPathParamDtoSchema, productQueryParamSchema } from "@dairy/dal/schemas";
import type { ProductCategory, ProductDto } from "@dairy/dal/schemas";
import { ProductService } from "@dairy/lib/services";
import { GraphQLError } from "graphql";
import { container } from "tsyringe";
import { RequestUser } from "@dairy/lib/utils";

type ProductParams = {
  search?: string | null;
  category?: ProductCategory | null;
};

export type GraphqlContext = {
  user: RequestUser | null;
};

const validationError = (
  message: string,
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
): GraphQLError =>
  new GraphQLError(message, {
    extensions: {
      code: "BAD_USER_INPUT",
      issues: issues.map(({ path, message: issueMessage }) => ({ path, message: issueMessage })),
    },
  });

const runProductQuery = async <T>(query: () => Promise<T>): Promise<T> => {
  try {
    return await query();
  } catch (error) {
    if (error instanceof GraphQLError) throw error;
    console.error("Unexpected error:", error);
    throw new GraphQLError("Unexpected error.", {
      extensions: { code: "INTERNAL_SERVER_ERROR" },
    });
  }
};

export const productTypeDefs = /* GraphQL */ `
  enum ProductCategory {
    MILK
    CHEESE
    YOGURT
    BUTTER
    CREAM
    GHEE
  }

  input ProductParams {
    search: String
    category: ProductCategory
  }

  type Product {
    id: ID!
    name: String!
    category: ProductCategory!
    price: Float!
    description: String
    imageUrl: String
    stockQuantity: Int!
    createdAt: String!
    updatedAt: String!
    sku: String!
    unit: String!
  }

  type Query {
    products(params: ProductParams): [Product!]!
    product(id: ID!): Product
  }
`;

export const productResolvers = {
  products: (
    _parent: unknown,
    args: { params?: ProductParams | null },
    context: GraphqlContext,
  ): Promise<ProductDto[]> => {
    // log the context for debugging purposes
    console.log("Context:", context.user);
    const filters = productQueryParamSchema.safeParse(args.params ?? {});
    if (!filters.success) {
      throw validationError("Invalid product filters", filters.error.issues);
    }

    return runProductQuery(() => container.resolve(ProductService).search(filters.data));
  },
  product: (_parent: unknown, args: { id: string }): Promise<ProductDto | null> => {
    const result = productIdPathParamDtoSchema.safeParse({ productId: args.id });
    if (!result.success) {
      throw validationError("Invalid product ID", result.error.issues);
    }

    return runProductQuery(() => container.resolve(ProductService).getOne(result.data.productId));
  },
};
