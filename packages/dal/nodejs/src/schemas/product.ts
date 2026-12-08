import { z } from "zod";
import { createBaseResponseSchema } from "./base.js";
import { ProductCategory } from "./enums.js";

/** Body accepted by `POST /products`. */
export const postProductDtoSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[A-Z0-9-]+$/, "SKU may only contain upper-case letters, digits and dashes"),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).default(""),
  category: z.enum(ProductCategory),
  price: z.number().positive().max(100000),
  unit: z.string().trim().min(1).max(40),
  stockQuantity: z.number().int().min(0).max(1_000_000),
  // Only http(s) URLs are allowed so the UI never renders `javascript:`/`data:` sources.
  imageUrl: z
    .url({ protocol: /^https?$/ })
    .max(2048)
    .nullable()
    .optional(),
});

/** Body accepted by `PUT /products/{productId}` (full replacement). */
export const putProductDtoSchema = postProductDtoSchema;

/** Product as returned by the API. */
export const productDtoSchema = z.object({
  id: z.uuid(),
  sku: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.enum(ProductCategory),
  price: z.number(),
  unit: z.string(),
  stockQuantity: z.number().int(),
  imageUrl: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Query string accepted by `GET /products`. */
export const productQueryParamSchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum(ProductCategory).optional(),
});

/** Path parameters for `/products/{productId}`. */
export const productIdPathParamDtoSchema = z.object({
  productId: z.uuid(),
});

export const productResponseDtoSchema = createBaseResponseSchema(productDtoSchema);
export const productsResponseDtoSchema = createBaseResponseSchema(z.array(productDtoSchema));

export type PostProductDto = z.infer<typeof postProductDtoSchema>;
export type PutProductDto = z.infer<typeof putProductDtoSchema>;
export type ProductDto = z.infer<typeof productDtoSchema>;
export type ProductQueryParamDto = z.infer<typeof productQueryParamSchema>;
export type ProductIdPathParamDto = z.infer<typeof productIdPathParamDtoSchema>;
