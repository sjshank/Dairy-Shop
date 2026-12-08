import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import type { Request, Response } from "express";
import { convertToEvent } from "./convert-to-event.js";

import { handler as loginLambda } from "@dairy/lambda-functions/src/auth/login/index.js";
import { handler as meLambda } from "@dairy/lambda-functions/src/auth/me/index.js";
import { handler as registerLambda } from "@dairy/lambda-functions/src/auth/register/index.js";
import { handler as addCartItemLambda } from "@dairy/lambda-functions/src/carts/add-cart-item/index.js";
import { handler as clearCartLambda } from "@dairy/lambda-functions/src/carts/clear-cart/index.js";
import { handler as createCartLambda } from "@dairy/lambda-functions/src/carts/create-cart/index.js";
import { handler as getCartLambda } from "@dairy/lambda-functions/src/carts/get-cart/index.js";
import { handler as removeCartItemLambda } from "@dairy/lambda-functions/src/carts/remove-cart-item/index.js";
import { handler as updateCartItemLambda } from "@dairy/lambda-functions/src/carts/update-cart-item/index.js";
import { handler as createOrderLambda } from "@dairy/lambda-functions/src/orders/create-order/index.js";
import { handler as getOrderLambda } from "@dairy/lambda-functions/src/orders/get-order/index.js";
import { handler as getOrdersLambda } from "@dairy/lambda-functions/src/orders/get-orders/index.js";
import { handler as createProductLambda } from "@dairy/lambda-functions/src/products/create-product/index.js";
import { handler as deleteProductLambda } from "@dairy/lambda-functions/src/products/delete-product/index.js";
import { handler as getProductLambda } from "@dairy/lambda-functions/src/products/get-product/index.js";
import { handler as getProductsLambda } from "@dairy/lambda-functions/src/products/get-products/index.js";
import { handler as updateProductLambda } from "@dairy/lambda-functions/src/products/update-product/index.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LambdaHandler = (event: any, context?: any) => Promise<any>;

/**
 * Adapts a Lambda handler into an Express route handler: Express request -> API Gateway event ->
 * Middy handler -> API Gateway result -> Express response.
 * @param lambda - Middy-wrapped Lambda handler
 * @returns express handler
 */
const processRequest =
  (lambda: LambdaHandler) =>
  async (req: Request, res: Response): Promise<void> => {
    const startedAt = Date.now();
    try {
      const event: APIGatewayProxyEvent = convertToEvent(req);
      const { statusCode, body, headers } = (await lambda(event, {})) as APIGatewayProxyResult;
      res.set(headers as Record<string, string>);
      res.status(statusCode).type("application/json").send(body);
      console.log(
        JSON.stringify({
          level: "info",
          msg: "request",
          method: req.method,
          path: req.path,
          statusCode,
          ms: Date.now() - startedAt,
        }),
      );
    } catch (error) {
      console.error(
        JSON.stringify({ level: "error", msg: "unhandled lambda error", path: req.path, error: String(error) }),
      );
      res.status(500).json({ success: false, error: "Internal server error" });
    }
  };

// Auth
export const register = processRequest(registerLambda);
export const login = processRequest(loginLambda);
export const me = processRequest(meLambda);

// Products
export const getProducts = processRequest(getProductsLambda);
export const getProduct = processRequest(getProductLambda);
export const createProduct = processRequest(createProductLambda);
export const updateProduct = processRequest(updateProductLambda);
export const deleteProduct = processRequest(deleteProductLambda);

// Carts
export const createCart = processRequest(createCartLambda);
export const getCart = processRequest(getCartLambda);
export const addCartItem = processRequest(addCartItemLambda);
export const updateCartItem = processRequest(updateCartItemLambda);
export const removeCartItem = processRequest(removeCartItemLambda);
export const clearCart = processRequest(clearCartLambda);

// Orders
export const createOrder = processRequest(createOrderLambda);
export const getOrders = processRequest(getOrdersLambda);
export const getOrder = processRequest(getOrderLambda);
