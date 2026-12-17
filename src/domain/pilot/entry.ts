/**
 * The form the team fills in from a person's CRC self-enquiry report, and the checks it must
 * pass before a second team member can publish it. Pure, so every check is tested.
 */
import {
  ACCOUNT_TYPE_LABELS,
  bandForScore,
  SCORE_MAX,
  SCORE_MIN,
  type AccountStatus,
  type AccountType,
  type CreditReport,
  type EnquiryPurpose,
  type MonthStatus,
} from "@/domain/credit";

export const ACCOUNT_STATUSES: Array<{ value: AccountStatus; label: string }> = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
  { value: "in_default", label: "Not paid as agreed" },
  { value: "written_off", label: "Written off" },
];

export const SEARCH_PURPOSES: Array<{ value: EnquiryPurpose; label: string }> = [
  { value: "loan_application", label: "Loan application" },
  { value: "phone_plan_application", label: "Phone plan application" },
  { value: "credit_card_application", label: "Credit card application" },
  { value: "other", label: "Other" },
];

export const ACCOUNT_TYPES = Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => ({
  value: value as AccountType,
  label,
}));

export const MONTH_VALUES: MonthStatus[] = ["on_time", "late", "none"];

/** As typed: every number is a string until it's checked. */
export interface AccountEntry {
  accountType: string;
  lenderName: string;
  status: string;
  balance: string;
  originalAmount: string;
  openedOn: string;
  closedOn: string;
  paymentsOnTime: string;
  paymentsLate: string;
  lastLateDate: string;
  /** The last 12 months on the report, oldest first. */
  monthlyHistory: string[];
  nameMatches: boolean;
  addressMatches: boolean;
  phoneMatches: boolean;
}

export interface SearchEntry {
  lenderName: string;
  enquiryDate: string;
  purpose: string;
}

export interface PilotEntry {
  /** The date CRC made the report, from the top of the document. */
  reportDate: string;
  /** The report says CRC has no credit file for this person. */
  noFile: boolean;
  score: string;
  accounts: AccountEntry[];
  searches: SearchEntry[];
}

export function emptyAccount(): AccountEntry {
  return {
    accountType: "personal_loan",
    lenderName: "",
    status: "open",
    balance: "",
    originalAmount: "",
    openedOn: "",
    closedOn: "",
    paymentsOnTime: "0",
    paymentsLate: "0",
    lastLateDate: "",
    monthlyHistory: Array(12).fill("none"),
    nameMatches: true,
    addressMatches: true,
    phoneMatches: true,
  };
}

export function emptySearch(): SearchEntry {
  return { lenderName: "", enquiryDate: "", purpose: "loan_application" };
}

export function emptyEntry(): PilotEntry {
  return { reportDate: "", noFile: false, score: "", accounts: [], searches: [] };
}

/** Reads a saved entry back, filling anything missing (drafts can be partial). */
export function normaliseEntry(value: unknown): PilotEntry {
  const v = (value && typeof value === "object" ? value : {}) as Partial<PilotEntry>;
  const str = (x: unknown) => (typeof x === "string" ? x : "");
  return {
    reportDate: str(v.reportDate),
    noFile: v.noFile === true,
    score: str(v.score),
    accounts: Array.isArray(v.accounts)
      ? v.accounts.map((a) => {
          const base = emptyAccount();
          const x = (a ?? {}) as Partial<AccountEntry>;
          return {
            ...base,
            ...Object.fromEntries(
              Object.entries(x).filter(
                ([k, val]) => k in base && typeof val === typeof base[k as keyof AccountEntry],
              ),
            ),
            monthlyHistory: Array.from({ length: 12 }, (_, i) =>
              MONTH_VALUES.includes(x.monthlyHistory?.[i] as MonthStatus)
                ? (x.monthlyHistory?.[i] as string)
                : "none",
            ),
          } as AccountEntry;
        })
      : [],
    searches: Array.isArray(v.searches)
      ? v.searches.map((sr) => ({ ...emptySearch(), ...(sr as Partial<SearchEntry>) }))
      : [],
  };
}

/** "₦1,200,000" or "1200000" → 1200000. Null if it isn't a whole naira amount. */
export function parseNaira(value: string): number | null {
  const cleaned = value.replace(/[₦,\s]/g, "").replace(/^N/i, "");
  if (!/^\d{1,12}$/.test(cleaned)) return null;
  return Number(cleaned);
}

function parseCount(value: string): number | null {
  const v = value.trim();
  return /^\d{1,3}$/.test(v) ? Number(v) : null;
}

/** A real calendar date, yyyy-mm-dd. */
function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export type EntryErrors = Record<string, string>;

export type CheckedEntry =
  | {
      ok: true;
      result:
        | { kind: "no_file"; reportDate: string }
        | { kind: "found"; report: Omit<CreditReport, "consentId"> };
    }
  | { ok: false; errors: EntryErrors };

/**
 * Checks the entry. Error keys name the field: "score", "accounts.0.balance",
 * "searches.1.enquiryDate". `today` is a yyyy-mm-dd date in Lagos time.
 */
export function checkEntry(entry: PilotEntry, today: string): CheckedEntry {
  const errors: EntryErrors = {};
  const { reportDate } = entry;
  if (!isDate(reportDate)) errors.reportDate = "Type the date on the report.";
  else if (reportDate > today) errors.reportDate = "The report date can't be in the future.";
  const latest = isDate(reportDate) && reportDate <= today ? reportDate : today;

  if (entry.noFile) {
    if (entry.score.trim()) errors.score = "A report with no credit file has no score. Clear it.";
    if (entry.accounts.length)
      errors.accounts = "A report with no credit file has no accounts. Remove them.";
    if (entry.searches.length)
      errors.searches = "A report with no credit file has no searches. Remove them.";
    return Object.keys(errors).length
      ? { ok: false, errors }
      : { ok: true, result: { kind: "no_file", reportDate } };
  }

  const score = /^\d{3}$/.test(entry.score.trim()) ? Number(entry.score.trim()) : NaN;
  if (!(score >= SCORE_MIN && score <= SCORE_MAX)) {
    errors.score = `Type the score: a number from ${SCORE_MIN} to ${SCORE_MAX}.`;
  }

  const accounts = entry.accounts.map((a, i) => {
    const key = (f: string) => `accounts.${i}.${f}`;
    if (!(a.accountType in ACCOUNT_TYPE_LABELS)) errors[key("accountType")] = "Choose the type.";
    if (a.lenderName.trim().length < 2) errors[key("lenderName")] = "Type the lender's name.";
    if (!ACCOUNT_STATUSES.some((s) => s.value === a.status))
      errors[key("status")] = "Choose the status.";
    const balance = parseNaira(a.balance);
    const original = parseNaira(a.originalAmount);
    if (balance === null) errors[key("balance")] = "Type the balance in naira, like 42,000.";
    if (original === null) errors[key("originalAmount")] = "Type the amount borrowed in naira.";
    if (!isDate(a.openedOn)) errors[key("openedOn")] = "Type the date it was opened.";
    else if (a.openedOn > latest) errors[key("openedOn")] = "It can't open after the report date.";
    if (a.closedOn && !isDate(a.closedOn))
      errors[key("closedOn")] = "Type a real date, or leave it empty.";
    else if (a.closedOn && isDate(a.openedOn) && a.closedOn < a.openedOn) {
      errors[key("closedOn")] = "It can't close before it opened.";
    }
    if (a.status === "closed" && !a.closedOn)
      errors[key("closedOn")] = "A closed account needs the date it closed.";
    const onTime = parseCount(a.paymentsOnTime);
    const late = parseCount(a.paymentsLate);
    if (onTime === null) errors[key("paymentsOnTime")] = "Type a whole number.";
    if (late === null) errors[key("paymentsLate")] = "Type a whole number.";
    if (late && !isDate(a.lastLateDate))
      errors[key("lastLateDate")] = "Type the date of the last late payment.";
    if (a.lastLateDate && isDate(a.lastLateDate) && a.lastLateDate > latest) {
      errors[key("lastLateDate")] = "It can't be after the report date.";
    }
    const strip = a.monthlyHistory as MonthStatus[];
    if (strip.length !== 12 || strip.some((m) => !MONTH_VALUES.includes(m))) {
      errors[key("monthlyHistory")] = "Set each of the 12 months.";
    } else if (late !== null && strip.filter((m) => m === "late").length > late) {
      errors[key("monthlyHistory")] = "More late months are ticked than late payments typed.";
    }
    return {
      id: `entry-${i}`,
      accountType: a.accountType as AccountType,
      lenderName: a.lenderName.trim(),
      status: a.status as AccountStatus,
      balance: balance ?? 0,
      originalAmount: original ?? 0,
      openedOn: a.openedOn,
      closedOn: a.closedOn || null,
      paymentsOnTime: onTime ?? 0,
      paymentsLate: late ?? 0,
      lastLateDate: late ? a.lastLateDate || null : null,
      monthlyHistory: strip,
      detailsMatch: { name: a.nameMatches, address: a.addressMatches, phone: a.phoneMatches },
    };
  });

  const enquiries = entry.searches.map((sr, i) => {
    const key = (f: string) => `searches.${i}.${f}`;
    if (sr.lenderName.trim().length < 2) errors[key("lenderName")] = "Type the lender's name.";
    if (!isDate(sr.enquiryDate)) errors[key("enquiryDate")] = "Type the date of the search.";
    else if (sr.enquiryDate > latest)
      errors[key("enquiryDate")] = "It can't be after the report date.";
    if (!SEARCH_PURPOSES.some((p) => p.value === sr.purpose))
      errors[key("purpose")] = "Choose why they searched.";
    return {
      id: `entry-search-${i}`,
      lenderName: sr.lenderName.trim(),
      enquiryDate: sr.enquiryDate,
      purpose: sr.purpose as EnquiryPurpose,
    };
  });

  if (Object.keys(errors).length) return { ok: false, errors };
  // Midday in Lagos on the report date.
  const pulledAt = `${reportDate}T11:00:00.000Z`;
  return {
    ok: true,
    result: {
      kind: "found",
      report: {
        bureau: "CRC",
        pulledAt,
        score,
        scoreBand: bandForScore(score),
        accounts,
        enquiries,
        scoreHistory: [{ score, recordedAt: pulledAt }],
      },
    },
  };
}

/** Today's date in Lagos, yyyy-mm-dd. */
export function lagosToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(now);
}
