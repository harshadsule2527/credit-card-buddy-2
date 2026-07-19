/** Coerce PostgreSQL numeric strings to JS numbers for Zod validation */

export function toNum(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return isNaN(n) ? null : n;
}

export function parseCard(card: Record<string, unknown>) {
  return {
    ...card,
    creditLimit: card.creditLimit != null ? toNum(card.creditLimit) : null,
    minimumPayment: card.minimumPayment != null ? toNum(card.minimumPayment) : null,
  };
}

export function parseBill(bill: Record<string, unknown>) {
  return {
    ...bill,
    amount: toNum(bill.amount),
    minimumPayment: bill.minimumPayment != null ? toNum(bill.minimumPayment) : null,
  };
}

export function parseBillWithCard(row: Record<string, unknown>) {
  return {
    ...parseBill(row),
    card: parseCard(row.card as Record<string, unknown>),
  };
}
