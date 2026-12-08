import { ValueTransformer } from "typeorm";

/**
 * PostgreSQL returns `numeric` columns as strings to avoid precision loss.
 * This transformer converts them to JS numbers on read (prices are 2-decimal, so this is safe).
 */
export const numericTransformer: ValueTransformer = {
  to: (value: number | null | undefined) => value,
  from: (value: string | null) => (value === null ? null : Number.parseFloat(value)),
};
