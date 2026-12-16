import "reflect-metadata";
import { createSchema, createYoga } from "graphql-yoga";
import { RequestUser, verifyAccessToken } from "@dairy/lib/utils";
import { orderResolvers, orderTypeDefs } from "./order-graphql";
import { productResolvers, productTypeDefs } from "./product-graphql";

export type GraphqlContext = {
  user: RequestUser | null;
};

export const schema = createSchema<GraphqlContext>({
  typeDefs: [productTypeDefs, orderTypeDefs],
  resolvers: {
    Query: {
      ...productResolvers,
      ...orderResolvers,
    },
  },
});

export const graphqlHandler = createYoga({
  schema: schema,
  context: async ({ request }) => {
    const authorization = request.headers.get("authorization");
    const token = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];

    return {
      user: token ? await verifyAccessToken(token) : null,
    };
  },
});
