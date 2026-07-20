/**
 * Date helpers anchored to India Standard Time (IST, UTC+5:30).
 *
 * Bill due dates are date-only values (YYYY-MM-DD). Computing "today" from a
 * UTC instant can roll over a day early/late for Indian users, so we derive the
 * calendar date in IST explicitly. IST has no daylight saving, so a fixed
 * +05:30 offset is always correct.
 */

const IST_TIMEZONE = "Asia/Kolkata";

// en-CA formats as YYYY-MM-DD, which matches Postgres `date` string format.
const istDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: IST_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Current calendar date in IST as YYYY-MM-DD. */
export function todayIST(): string {
  return istDateFormatter.format(new Date());
}

/** Calendar date `days` from today (IST) as YYYY-MM-DD. */
export function daysFromTodayIST(days: number): string {
  const d = parseISODate(todayIST());
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split("T")[0];
}

/** First day of the current IST month as YYYY-MM-DD. */
export function startOfMonthIST(): string {
  return `${todayIST().slice(0, 7)}-01`;
}

/** Last day of the current IST month as YYYY-MM-DD. */
export function endOfMonthIST(): string {
  const [year, month] = todayIST().split("-").map(Number);
  // Day 0 of next month = last day of this month. Use UTC to avoid tz drift.
  const d = new Date(Date.UTC(year, month, 0));
  return d.toISOString().split("T")[0];
}

/** Parse a YYYY-MM-DD string to a UTC-midnight Date for arithmetic. */
function parseISODate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/** Normalize a Date or string to a YYYY-MM-DD string. */
export function toDateString(value: Date | string): string {
  return value instanceof Date ? value.toISOString().split("T")[0] : String(value);
}
