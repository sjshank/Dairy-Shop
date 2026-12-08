import { z } from "zod";

/** Standard `{ success: true }` body returned by endpoints that have no payload. */
export const emptySuccessReturnSchema = z.object({
  success: z.boolean(),
});

/**
 * Wraps an item schema into the standard API envelope `{ success, data }`.
 * Used as `outputBodySchema` by the validator middleware.
 * @param itemSchema - schema of the `data` payload
 * @returns envelope schema
 */
export const createBaseResponseSchema = <ItemType extends z.ZodTypeAny>(itemSchema: ItemType) =>
  z.object({
    success: z.boolean(),
    data: itemSchema,
  });

export type EmptySuccessReturn = z.infer<typeof emptySuccessReturnSchema>;
