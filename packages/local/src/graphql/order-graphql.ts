import { OrderDto } from "@dairy/dal/schemas";
import { OrderService } from "@dairy/lib/services";
import { RequestUser } from "@dairy/lib/utils";
import { GraphQLError } from "graphql";
import { container } from "tsyringe";
import { GraphqlContext } from "./product-graphql";

const runOrderQuery = async <T>(query: () => Promise<T>): Promise<T> => {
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

export const orderTypeDefs = /* GraphQL */ `
  enum OrderStatus {
    PLACED
    CANCELLED
  }

  type OrderItem {
    id: ID!
    productId: ID
    quantity: Int!
    sku: String!
    productName: String!
    unit: String!
    unitPrice: Float!
    lineTotal: Float!
  }

  type Order {
    id: ID!
    orderNumber: String!
    status: OrderStatus!
    customerName: String!
    customerEmail: String!
    shippingAddress: String!
    notes: String
    items: [OrderItem!]!
    itemCount: Int!
    subtotal: Float!
    tax: Float!
    total: Float!
    createdAt: String!
  }

  type Query {
    orders: [Order!]!
    order(id: ID!): Order
  }
`;

const verifyUser = (context: GraphqlContext): RequestUser => {
  if (!context.user) {
    throw new GraphQLError("Authentication required", {
      extensions: { code: "UNAUTHENTICATED" },
    });
  }
  if (!context.user.roles.includes("isCustomer")) {
    throw new GraphQLError("You do not have permission to perform this action", {
      extensions: { code: "FORBIDDEN" },
    });
  }
  return context.user;
};

export const orderResolvers = {
  orders: async (_parent: unknown, _args: unknown, context: GraphqlContext): Promise<OrderDto[]> => {
    const user = verifyUser(context);
    return await runOrderQuery(async () => await container.resolve(OrderService).getAll(user.id));
  },
  order: async (_parent: unknown, args: { id: string }, context: GraphqlContext): Promise<OrderDto | null> => {
    const user = verifyUser(context);
    return await runOrderQuery(async () => await container.resolve(OrderService).getOne(user.id, args.id));
  },
};
