import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";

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

export const FIT_TEXT: Record<FitLabel, string> = en.offerWords.fit;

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

type OfferWords = Messages["offerWords"];

/** "Close" means within 2 months, at the limit for late payments, or within 20 score points. */
export function checkFit(
  rules: EligibilityRules,
  p: FitProfile,
  m: OfferWords = en.offerWords,
): Fit {
  const months = (n: number) => say(n === 1 ? m.monthOne : m.monthMany, { n });
  const c = m.checks;
  const checks: RuleCheck[] = [];
  if (rules.minOnTimeMonths && rules.minOnTimeMonths > 0) {
    const need = rules.minOnTimeMonths;
    if (!p.hasFile) {
      checks.push({ met: false, close: false, text: say(c.noRecord, { months: months(need) }) });
    } else {
      const met = p.onTimeMonths >= need;
      checks.push({
        met,
        close: met && p.onTimeMonths - need < 2,
        text: met
          ? say(c.onTimeMet, { months: months(p.onTimeMonths), need })
          : say(c.onTimeShort, { n: p.onTimeMonths, need }),
      });
    }
  }
  if (rules.maxLate12m !== undefined && p.hasFile) {
    const max = rules.maxLate12m;
    const met = p.late12m <= max;
    const accept = max === 0 ? c.acceptNone : say(c.acceptUpTo, { max });
    checks.push({
      met,
      close: met && p.late12m > 0 && p.late12m === max,
      text: met
        ? p.late12m === 0
          ? c.noLate
          : say(p.late12m === 1 ? c.lateOkOne : c.lateOkMany, { n: p.late12m, max })
        : say(p.late12m === 1 ? c.lateTooManyOne : c.lateTooManyMany, {
            n: p.late12m,
            max: accept,
          }),
    });
  }
  if (rules.noUnpaidAccounts && p.hasFile) {
    const met = p.unpaidAccounts === 0;
    checks.push({ met, close: false, text: met ? c.noUnpaid : c.unpaid });
  }
  if (rules.minScore !== undefined) {
    if (p.score === null) {
      checks.push({ met: false, close: false, text: say(c.noScore, { min: rules.minScore }) });
    } else {
      const met = p.score >= rules.minScore;
      checks.push({
        met,
        close: met && p.score - rules.minScore < 20,
        text: say(met ? c.scoreMet : c.scoreShort, { score: p.score, min: rules.minScore }),
      });
    }
  }
  const failed = checks.find((x) => !x.met);
  const label: FitLabel = failed
    ? "not_yet"
    : checks.some((x) => x.close)
      ? "good_chance"
      : "likely";
  return {
    label,
    checks,
    reason: failed?.text ?? null,
    lenderAsks: (rules.asks ?? []).map((x) => m.asks[x]),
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
