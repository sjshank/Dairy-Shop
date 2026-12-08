/** Flat sales tax applied to every cart/order. */
export const TAX_RATE = 0.05;

/** Result of pricing a set of lines. */
export interface PriceTotals {
  subtotal: number;
  tax: number;
  total: number;
}

/**
 * Converts a currency amount to integer cents to avoid floating point drift.
 * @param amount - amount in currency units
 * @returns amount in cents
 */
export const toCents = (amount: number): number => Math.round(amount * 100);

/**
 * Converts integer cents back to currency units.
 * @param cents - amount in cents
 * @returns amount in currency units
 */
export const fromCents = (cents: number): number => cents / 100;

/**
 * Computes the total for a single line.
 * @param unitPrice - price per unit
 * @param quantity - number of units
 * @returns line total rounded to 2 decimals
 */
export const calculateLineTotal = (unitPrice: number, quantity: number): number =>
  fromCents(toCents(unitPrice) * quantity);

/**
 * Computes subtotal, tax and grand total for a list of line totals.
 * @param lineTotals - totals of each line
 * @returns subtotal, tax and total
 */
export const calculateTotals = (lineTotals: number[]): PriceTotals => {
  const subtotalCents = lineTotals.reduce((sum, line) => sum + toCents(line), 0);
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  return {
    subtotal: fromCents(subtotalCents),
    tax: fromCents(taxCents),
    total: fromCents(subtotalCents + taxCents),
  };
};
