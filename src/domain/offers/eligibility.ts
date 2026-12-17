/**
 * Fit labels: Cashara's estimate of how a lender's rules match someone's report. Never a
 * decision: the lender decides (principle 6). Rules are data per product, edited in admin.
 */
import type { CreditReport } from "@/domain/credit";
import { onTimeMonths } from "@/domain/tips/rules";

export interface EligibilityRules {
  /** Months of on-time payments the lender looks for. */
  minOnTimeMonths?: number;
  /** Most late payments in the last 12 months the lender accepts. */
  maxLate12m?: number;
  /** No account "not paid as agreed" or written off. */
  noUnpaidAccounts?: boolean;
  /** Lowest CRC score the lender usually accepts. */
  minScore?: number;
  /** What the lender asks for itself, which Cashara doesn't collect. */
  asks?: Array<"income" | "employment" | "address">;
}

export type FitLabel = "likely" | "good_chance" | "not_yet";

export const FIT_TEXT: Record<FitLabel, string> = {
  likely: "Likely approval",
  good_chance: "Good chance",
  not_yet: "Not yet",
};

/** What the rules are compared with, read from the report. */
export interface FitProfile {
  hasFile: boolean;
  score: number | null;
  onTimeMonths: number;
  late12m: number;
  unpaidAccounts: number;
  /** Records that don't look like the person's: they may be holding the score down. */
  recordsToCheck: number;
}

function isOwn(a: CreditReport["accounts"][number]) {
  return a.detailsMatch.name && a.detailsMatch.address && a.detailsMatch.phone;
}

export function fitProfile(report: CreditReport | null): FitProfile {
  if (!report) {
    return {
      hasFile: false,
      score: null,
      onTimeMonths: 0,
      late12m: 0,
      unpaidAccounts: 0,
      recordsToCheck: 0,
    };
  }
  const own = report.accounts.filter(isOwn);
  const longest = Math.max(
    onTimeMonths(report),
    ...own.filter((a) => a.paymentsLate === 0).map((a) => a.paymentsOnTime),
    0,
  );
  return {
    hasFile: true,
    score: report.score,
    onTimeMonths: longest,
    late12m: own.reduce((n, a) => n + a.monthlyHistory.filter((m) => m === "late").length, 0),
    unpaidAccounts: own.filter((a) => a.status === "in_default" || a.status === "written_off")
      .length,
    recordsToCheck: report.accounts.length - own.length,
  };
}

export interface RuleCheck {
  met: boolean;
  /** Met, but only just. */
  close: boolean;
  text: string;
}

export interface Fit {
  label: FitLabel;
  checks: RuleCheck[];
  /** The first unmet rule, for the card: "You have 8 of 12 months of on-time payments". */
  reason: string | null;
  lenderAsks: string[];
}

const ASKS: Record<NonNullable<EligibilityRules["asks"]>[number], string> = {
  income: "The lender will also ask about your income.",
  employment: "The lender will also ask about your job.",
  address: "The lender will also check your address.",
};

const months = (n: number) => `${n} ${n === 1 ? "month" : "months"}`;

/** "Close" means within 2 months, at the limit for late payments, or within 20 score points. */
export function checkFit(rules: EligibilityRules, p: FitProfile): Fit {
  const checks: RuleCheck[] = [];
  if (rules.minOnTimeMonths && rules.minOnTimeMonths > 0) {
    const need = rules.minOnTimeMonths;
    if (!p.hasFile) {
      checks.push({
        met: false,
        close: false,
        text: `You don't have a credit record yet. This lender looks for ${months(need)} of on-time payments.`,
      });
    } else {
      const met = p.onTimeMonths >= need;
      checks.push({
        met,
        close: met && p.onTimeMonths - need < 2,
        text: met
          ? `${months(p.onTimeMonths)} of on-time payments (they look for ${need})`
          : `You have ${p.onTimeMonths} of ${need} months of on-time payments`,
      });
    }
  }
  if (rules.maxLate12m !== undefined && p.hasFile) {
    const max = rules.maxLate12m;
    const met = p.late12m <= max;
    checks.push({
      met,
      close: met && p.late12m > 0 && p.late12m === max,
      text: met
        ? p.late12m === 0
          ? "No late payments in the last 12 months"
          : `${p.late12m} late ${p.late12m === 1 ? "payment" : "payments"} in 12 months (they accept up to ${max})`
        : `You've had ${p.late12m} late ${p.late12m === 1 ? "payment" : "payments"} in 12 months. They accept ${max === 0 ? "none" : `up to ${max}`}`,
    });
  }
  if (rules.noUnpaidAccounts && p.hasFile) {
    const met = p.unpaidAccounts === 0;
    checks.push({
      met,
      close: false,
      text: met ? "No accounts left unpaid" : "You have an account that isn't paid as agreed",
    });
  }
  if (rules.minScore !== undefined) {
    if (p.score === null) {
      checks.push({
        met: false,
        close: false,
        text: `You don't have a score yet. They usually look for ${rules.minScore} or more`,
      });
    } else {
      const met = p.score >= rules.minScore;
      checks.push({
        met,
        close: met && p.score - rules.minScore < 20,
        text: met
          ? `Score of ${p.score} (they usually look for ${rules.minScore} or more)`
          : `Your score is ${p.score}. They usually look for ${rules.minScore} or more`,
      });
    }
  }
  const failed = checks.find((c) => !c.met);
  const label: FitLabel = failed
    ? "not_yet"
    : checks.some((c) => c.close)
      ? "good_chance"
      : "likely";
  return {
    label,
    checks,
    reason: failed?.text ?? null,
    lenderAsks: (rules.asks ?? []).map((a) => ASKS[a]),
  };
}

export const FIT_ORDER: FitLabel[] = ["likely", "good_chance", "not_yet"];

/** Reads rules saved as JSON, keeping only fields it knows (admin edits them). */
export function parseRules(value: unknown): EligibilityRules {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const int = (x: unknown) =>
    typeof x === "number" && Number.isInteger(x) && x >= 0 ? x : undefined;
  const rules: EligibilityRules = {};
  if (int(v.minOnTimeMonths) !== undefined) rules.minOnTimeMonths = int(v.minOnTimeMonths);
  if (int(v.maxLate12m) !== undefined) rules.maxLate12m = int(v.maxLate12m);
  if (v.noUnpaidAccounts === true) rules.noUnpaidAccounts = true;
  if (int(v.minScore) !== undefined) rules.minScore = int(v.minScore);
  if (Array.isArray(v.asks)) {
    rules.asks = v.asks.filter(
      (a): a is "income" | "employment" | "address" =>
        a === "income" || a === "employment" || a === "address",
    );
  }
  return rules;
}
