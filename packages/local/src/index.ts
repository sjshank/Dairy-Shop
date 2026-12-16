import "reflect-metadata";
import express, { type NextFunction, type Request, type Response } from "express";
import {
  addCartItem,
  clearCart,
  createCart,
  createOrder,
  createProduct,
  deleteProduct,
  getCart,
  getOrder,
  getOrders,
  getProduct,
  getProducts,
  login,
  me,
  register,
  removeCartItem,
  updateCartItem,
  updateProduct,
} from "./lambdas.js";

import { DairyORM } from "@dairy/dal";
import { container } from "tsyringe";
import { graphqlHandler } from "./graphql/index.js";

const { PORT: port = "4000", WEB_ORIGIN = "http://localhost:3000" } = process.env;

const app = express();

/**
 * Answers CORS pre-flight requests (API Gateway does this in AWS). Actual responses get their
 * CORS headers from the `headerSetterMiddleware` inside each Lambda.
 * @param req - request
 * @param res - response
 * @param next - next middleware
 */
const corsPreflight = (req: Request, res: Response, next: NextFunction): void => {
  if (req.method !== "OPTIONS") return next();
  res.setHeader("Access-Control-Allow-Origin", WEB_ORIGIN);
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.sendStatus(204);
};

app.disable("x-powered-by");
app.use(corsPreflight);
app.use("/graphql", graphqlHandler);
app.use(express.json({ limit: "100kb" }));

// Health check
app.get("/heartbeat", (_req, res) => {
  res.json({ success: true, data: { status: "ok" } });
});

// Auth
app.post("/auth/register", register);
app.post("/auth/login", login);
app.get("/auth/me", me);

// Products
app.get("/products", getProducts);
app.get("/products/:productId", getProduct);
app.post("/products", createProduct);
app.put("/products/:productId", updateProduct);
app.delete("/products/:productId", deleteProduct);

// Carts
app.post("/carts", createCart);
app.get("/carts/:cartId", getCart);
app.post("/carts/:cartId/items", addCartItem);
app.delete("/carts/:cartId/items", clearCart);
app.put("/carts/:cartId/items/:productId", updateCartItem);
app.delete("/carts/:cartId/items/:productId", removeCartItem);

// Orders
app.get("/orders", getOrders);
app.get("/orders/:orderId", getOrder);
app.post("/orders", createOrder);

// Bind the DairyORM to the dependency-injection container.
// why do we need to bind the DairyORM to the container? This allows us to inject the ORM instance wherever it's needed using the dependency-injection container.
// is this necessary? Yes, it ensures that any part of the application that requires the DairyORM can have it injected automatically by the container.
// is this recommended flow? Yes, it is a common practice to bind shared services like the ORM to the container for consistent dependency management throughout the application.
await DairyORM.bindContainer(container, DairyORM, { useClass: DairyORM });

app.listen(Number(port), () => {
  console.log(JSON.stringify({ level: "info", msg: `Dairy API running at http://localhost:${port}` }));
});
