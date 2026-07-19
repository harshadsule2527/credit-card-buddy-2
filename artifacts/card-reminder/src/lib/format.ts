import { format as formatDate, parseISO } from "date-fns";

/**
 * App-wide formatting helpers, tailored to the Indian market.
 *
 * Currency: INR, formatted with the en-IN locale (lakh/crore grouping).
 * Dates: parsed as calendar dates (YYYY-MM-DD) and rendered without timezone
 * shifting — bill due dates are date-only values, not instants.
 */

export const APP_CURRENCY = "INR";
export const APP_LOCALE = "en-IN";

const currencyFormatter = new Intl.NumberFormat(APP_LOCALE, {
  style: "currency",
  currency: APP_CURRENCY,
});

const currencyFormatterNoDecimals = new Intl.NumberFormat(APP_LOCALE, {
  style: "currency",
  currency: APP_CURRENCY,
  maximumFractionDigits: 0,
});

export type FormatCurrencyOptions = {
  /** Drop paise for compact displays, e.g. ₹1,23,456 instead of ₹1,23,456.00 */
  maximumFractionDigits?: 0;
};

/** Format an amount as INR, e.g. ₹1,23,456.78 (or ₹1,23,456 with maximumFractionDigits: 0). */
export function formatCurrency(amount: number, options?: FormatCurrencyOptions): string {
  const formatter =
    options?.maximumFractionDigits === 0 ? currencyFormatterNoDecimals : currencyFormatter;
  return formatter.format(amount);
}

/**
 * Format a date-only string (YYYY-MM-DD) for display without timezone shift.
 * `parseISO` treats a bare date as local midnight, so the calendar day is preserved.
 */
export function formatDueDate(dateStr: string, pattern = "dd MMM yyyy"): string {
  return formatDate(parseISO(dateStr), pattern);
}
