/**
 * Credit report shapes shared by the bureau adapter, the database and the screens.
 * They mirror the credit_reports, report_accounts, report_enquiries and score_history
 * tables in supabase/migrations.
 */

export const SCORE_MIN = 300;
export const SCORE_MAX = 850;

export type ScoreBand = "low" | "fair" | "good" | "great";

/**
 * EXAMPLE bands used in the designs until CRC confirms its own. Cashara never
 * makes its own score: these only label the bureau's score in plain words.
 */
export const SCORE_BANDS: ReadonlyArray<{
  band: ScoreBand;
  label: string;
  from: number;
  to: number;
}> = [
  { band: "low", label: "Low", from: 300, to: 579 },
  { band: "fair", label: "Fair", from: 580, to: 669 },
  { band: "good", label: "Good", from: 670, to: 739 },
  { band: "great", label: "Great", from: 740, to: 850 },
];

export function bandForScore(score: number): ScoreBand {
  if (!Number.isInteger(score) || score < SCORE_MIN || score > SCORE_MAX) {
    throw new RangeError(`Score must be a whole number from ${SCORE_MIN} to ${SCORE_MAX}`);
  }
  const found = SCORE_BANDS.find((b) => score >= b.from && score <= b.to);
  if (!found) throw new RangeError(`No band for score ${score}`);
  return found.band;
}

export function bandLabel(band: ScoreBand): string {
  return SCORE_BANDS.find((b) => b.band === band)?.label ?? band;
}

/** Where a score sits on the 300–850 scale, from 0 to 1, for rings and bars. */
export function scoreFraction(score: number): number {
  return (Math.min(Math.max(score, SCORE_MIN), SCORE_MAX) - SCORE_MIN) / (SCORE_MAX - SCORE_MIN);
}

export type AccountType =
  | "phone_financing"
  | "salary_advance"
  | "personal_loan"
  | "rent_loan"
  | "business_loan"
  | "credit_card"
  | "solar_plan"
  | "car_loan"
  | "mortgage"
  | "other";

export type AccountStatus = "open" | "closed" | "in_default" | "written_off";

/** One month in an account's history, oldest first. */
export type MonthStatus = "on_time" | "late" | "none";

export interface ReportAccount {
  id: string;
  accountType: AccountType;
  lenderName: string;
  status: AccountStatus;
  /** Naira still owed. */
  balance: number;
  /** Naira first borrowed. */
  originalAmount: number;
  openedOn: string;
  closedOn: string | null;
  paymentsOnTime: number;
  paymentsLate: number;
  lastLateDate: string | null;
  /** The last 12 months, oldest first. */
  monthlyHistory: MonthStatus[];
  /** Whether the details on the record match the user's own. */
  detailsMatch: { name: boolean; address: boolean; phone: boolean };
}

export type EnquiryPurpose =
  "loan_application" | "phone_plan_application" | "credit_card_application" | "other";

export interface ReportEnquiry {
  id: string;
  lenderName: string;
  enquiryDate: string;
  purpose: EnquiryPurpose;
}

export interface ScoreHistoryPoint {
  score: number;
  recordedAt: string;
}

export interface CreditReport {
  bureau: "CRC";
  pulledAt: string;
  score: number;
  scoreBand: ScoreBand;
  accounts: ReportAccount[];
  enquiries: ReportEnquiry[];
  /** One point per pull, oldest first; the last one is this report's score. */
  scoreHistory: ScoreHistoryPoint[];
  /** The consent that allowed this pull. */
  consentId: string;
}

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  phone_financing: "Phone financing",
  salary_advance: "Salary advance",
  personal_loan: "Personal loan",
  rent_loan: "Rent loan",
  business_loan: "Business loan",
  credit_card: "Credit card",
  solar_plan: "Solar plan",
  car_loan: "Car loan",
  mortgage: "Mortgage",
  other: "Other credit",
};

/** Points gained (positive) or lost (negative) since the previous pull, or null if this is the first. */
export function scoreChange(report: CreditReport): number | null {
  const history = report.scoreHistory;
  if (history.length < 2) return null;
  const latest = history[history.length - 1];
  const previous = history[history.length - 2];
  if (!latest || !previous) return null;
  return latest.score - previous.score;
}

/** Simple counts for the report summary. Findings for tips come from the tips engine (Milestone 4). */
export function reportSummary(report: CreditReport, now: Date = new Date(report.pulledAt)) {
  const sixMonthsAgo = new Date(now);
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  return {
    accounts: report.accounts.length,
    openAccounts: report.accounts.filter((a) => a.status === "open").length,
    latePayments: report.accounts.reduce((sum, a) => sum + a.paymentsLate, 0),
    recordsToCheck: report.accounts.filter(
      (a) => !a.detailsMatch.name || !a.detailsMatch.address || !a.detailsMatch.phone,
    ).length,
    searchesLastSixMonths: report.enquiries.filter((e) => new Date(e.enquiryDate) >= sixMonthsAgo)
      .length,
    totalOwed: report.accounts.reduce((sum, a) => sum + a.balance, 0),
  };
}
