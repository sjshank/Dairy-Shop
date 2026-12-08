const currencyFormatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

/**
 * Formats a number as USD.
 * @param amount - amount
 * @returns formatted currency
 */
export const formatCurrency = (amount: number): string => currencyFormatter.format(amount);

/**
 * Formats an ISO timestamp for display.
 * @param iso - ISO date string
 * @returns formatted date/time
 */
export const formatDateTime = (iso: string): string => dateFormatter.format(new Date(iso));
