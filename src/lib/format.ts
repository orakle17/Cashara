/**
 * Nigerian formats used on every screen. Components must use these helpers
 * rather than formatting numbers, dates or phone numbers by hand.
 */

export const TIME_ZONE = "Africa/Lagos";

const groupedNumber = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });

/** ₦1,200,000 — whole naira, rounded, with a real minus sign for negatives. */
export function formatNaira(amount: number): string {
  if (!Number.isFinite(amount)) throw new RangeError("Amount must be a finite number");
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? "−" : "";
  return `${sign}₦${groupedNumber.format(Math.abs(rounded))}`;
}

function toDate(value: Date | string): Date {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) throw new RangeError(`Not a valid date: ${String(value)}`);
  return date;
}

const fullDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
});
const dayMonth = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  timeZone: TIME_ZONE,
});
const monthYear = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
});
const monthOnly = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: TIME_ZONE });
const timeOfDay = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: TIME_ZONE,
});

/** 12 December 2026, in West Africa Time. */
export function formatDate(value: Date | string): string {
  return fullDate.format(toDate(value));
}

/** 12 December, in West Africa Time. */
export function formatDayMonth(value: Date | string): string {
  return dayMonth.format(toDate(value));
}

/** December 2026, in West Africa Time. */
export function formatMonthYear(value: Date | string): string {
  return monthYear.format(toDate(value));
}

/** December, in West Africa Time. */
export function formatMonth(value: Date | string): string {
  return monthOnly.format(toDate(value));
}

/** 3:05 pm, in West Africa Time. */
export function formatTime(value: Date | string): string {
  return timeOfDay
    .format(toDate(value))
    .replace(/\s?([ap])\.?m\.?$/i, " $1m")
    .toLowerCase();
}

/**
 * Turns a Nigerian mobile number typed in any common way (0803…, 803…, 234803…, +234 803…)
 * into +234 followed by 10 digits. Returns null if it isn't a valid Nigerian mobile number.
 */
export function normalisePhone(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "");
  let national: string;
  if (/^\+234\d{10}$/.test(digits)) national = digits.slice(4);
  else if (/^234\d{10}$/.test(digits)) national = digits.slice(3);
  else if (/^0\d{10}$/.test(digits)) national = digits.slice(1);
  else if (/^\d{10}$/.test(digits)) national = digits;
  else return null;
  // Nigerian mobile numbers start 70, 71, 80, 81, 90 or 91 after the leading 0.
  if (!/^[789][01]\d{8}$/.test(national)) return null;
  return `+234${national}`;
}

/** +234 803 123 4567 — for showing a number already stored as +234XXXXXXXXXX. */
export function formatPhone(e164: string): string {
  const normalised = normalisePhone(e164);
  if (!normalised) throw new RangeError("Not a valid Nigerian mobile number");
  const n = normalised.slice(4);
  return `+234 ${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;
}

/** +234 803 *** 4567 — for team screens, which never show a whole phone number. */
export function maskPhone(e164: string | null | undefined): string {
  const normalised = normalisePhone(e164 ?? "");
  if (!normalised) return "No phone";
  const n = normalised.slice(4);
  return `+234 ${n.slice(0, 3)} *** ${n.slice(6)}`;
}

/** "1 month", "8 months". */
export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
