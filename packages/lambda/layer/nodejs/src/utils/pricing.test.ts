import { describe, expect, it } from "vitest";
import { calculateLineTotal, calculateTotals, TAX_RATE } from "./pricing.js";

describe("pricing", () => {
  it("computes line totals without floating point drift", () => {
    expect(calculateLineTotal(0.1, 3)).toBe(0.3);
    expect(calculateLineTotal(4.99, 2)).toBe(9.98);
  });

  it("computes subtotal, 5% tax and total in cents", () => {
    expect(TAX_RATE).toBe(0.05);
    expect(calculateTotals([9.98])).toEqual({ subtotal: 9.98, tax: 0.5, total: 10.48 });
    expect(calculateTotals([1.49, 2.79, 8.99])).toEqual({ subtotal: 13.27, tax: 0.66, total: 13.93 });
  });

  it("returns zeros for an empty cart", () => {
    expect(calculateTotals([])).toEqual({ subtotal: 0, tax: 0, total: 0 });
  });
});
