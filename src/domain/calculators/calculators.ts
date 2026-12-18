/**
 * The money-guide calculators. They run on the person's phone: nothing typed is sent to
 * Cashara. The loan sums are the same ones offers use (src/domain/offers/cost.ts), so a
 * calculator and an offer can never disagree.
 */
import { loanCost, planCost } from "@/domain/offers/cost";
import { parseNaira } from "@/domain/pilot/entry";
import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";

type CalcErrors = Messages["calc"]["errors"];

export type Fields = Record<string, string>;
export type Errors = Record<string, string>;

const blank = (v: string | undefined) => (v ?? "").trim() === "";

function naira(
  v: Fields,
  key: string,
  errors: Errors,
  opts: { required: boolean; min?: number },
  m: CalcErrors,
) {
  if (blank(v[key])) {
    if (opts.required) errors[key] = m.enterAmount;
    return 0;
  }
  const n = parseNaira(v[key]!);
  if (n === null) errors[key] = m.numbersOnly;
  else if (opts.min !== undefined && n < opts.min) errors[key] = m.aboveZero;
  return n ?? 0;
}

function months(v: Fields, key: string, errors: Errors, m: CalcErrors) {
  const t = (v[key] ?? "").trim();
  if (!/^\d{1,3}$/.test(t) || Number(t) < 1 || Number(t) > 360) {
    errors[key] = m.months;
    return 0;
  }
  return Number(t);
}

/** "5", "5.5", "5%" → 5.5. Up to 100% a month or 1,200% a year. */
function rate(v: Fields, key: string, per: "month" | "year", errors: Errors, m: CalcErrors) {
  const t = (v[key] ?? "").replace(/[%\s]/g, "");
  const max = per === "month" ? 100 : 1200;
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(t) || Number(t) > max) {
    errors[key] = say(m.rate, { max });
    return 0;
  }
  return Number(t);
}

export interface LoanResult {
  monthly: number;
  termMonths: number;
  fees: number;
  /** Fees + every monthly payment. */
  total: number;
  /** How much more than the amount borrowed. */
  cost: number;
  /** The same loan worked out the other way, to compare. */
  otherMethodTotal: number;
}

/**
 * A loan: amount, rate (per month or per year), months, one-off fees in naira, and how
 * interest is charged. A rate per year is divided by 12.
 */
export function loanCalc(
  v: Fields,
  m: CalcErrors = en.calc.errors,
): { ok: true; result: LoanResult } | { ok: false; errors: Errors } {
  const errors: Errors = {};
  const amount = naira(v, "amount", errors, { required: true, min: 1 }, m);
  const per = v.ratePer === "year" ? "year" : "month";
  const r = rate(v, "rate", per, errors, m);
  const term = months(v, "months", errors, m);
  const fees = naira(v, "fees", errors, { required: false }, m);
  const method = v.method === "reducing" ? "reducing" : "flat";
  if (Object.keys(errors).length) return { ok: false, errors };
  const pricing = (interestMethod: "flat" | "reducing") => ({
    kind: "loan" as const,
    minAmount: amount,
    maxAmount: amount,
    minTerm: term,
    maxTerm: term,
    monthlyRatePct: per === "year" ? r / 12 : r,
    interestMethod,
    upfrontFeePct: 0,
  });
  const main = loanCost(pricing(method), amount, term);
  const other = loanCost(pricing(method === "flat" ? "reducing" : "flat"), amount, term);
  const total = main.total + fees;
  return {
    ok: true,
    result: {
      monthly: main.monthly,
      termMonths: term,
      fees,
      total,
      cost: total - amount,
      otherMethodTotal: other.total + fees,
    },
  };
}

export interface PlanResult {
  total: number;
  /** How much more than the cash price (0 if the plan costs less). */
  extra: number;
}

/** A pay-small-small plan: deposit + monthly × months, against the cash price. */
export function planCalc(
  v: Fields,
  m: CalcErrors = en.calc.errors,
): { ok: true; result: PlanResult } | { ok: false; errors: Errors } {
  const errors: Errors = {};
  const price = naira(v, "price", errors, { required: true, min: 1 }, m);
  const deposit = naira(v, "deposit", errors, { required: false }, m);
  const monthly = naira(v, "monthly", errors, { required: true, min: 1 }, m);
  const term = months(v, "planMonths", errors, m);
  if (Object.keys(errors).length) return { ok: false, errors };
  const c = planCost({ kind: "plan", price, deposit, monthly, termMonths: term });
  return { ok: true, result: { total: c.total, extra: c.costOfCredit } };
}

/** Money in and money out, in the order the budget calculator shows them. */
export const BUDGET_IN = [
  ["pay", "Take-home pay"],
  ["otherIncome", "Other money coming in"],
] as const;

export const BUDGET_OUT = [
  ["rent", "Rent and bills"],
  ["food", "Food"],
  ["transport", "Transport and fuel"],
  ["school", "School fees"],
  ["data", "Data and airtime"],
  ["family", "Family support"],
  ["contributions", "Ajo, esusu and contributions"],
  ["repayments", "Loan repayments"],
  ["savings", "Savings"],
  ["other", "Other spending"],
] as const;

export interface BudgetResult {
  income: number;
  spending: number;
  /** What's left each month; below zero when spending is more than income. */
  left: number;
  /** Loan repayments as a share of what comes in, in whole percent (null with no income). */
  repaymentShare: number | null;
}

/** Empty boxes count as ₦0. Only take-home pay must be filled in. */
export function budgetCalc(
  v: Fields,
  m: CalcErrors = en.calc.errors,
): { ok: true; result: BudgetResult } | { ok: false; errors: Errors } {
  const errors: Errors = {};
  const income = BUDGET_IN.reduce(
    (sum, [key]) => sum + naira(v, key, errors, { required: key === "pay" }, m),
    0,
  );
  const spending = BUDGET_OUT.reduce(
    (sum, [key]) => sum + naira(v, key, errors, { required: false }, m),
    0,
  );
  if (Object.keys(errors).length) return { ok: false, errors };
  const repayments = parseNaira(v.repayments ?? "") ?? 0;
  return {
    ok: true,
    result: {
      income,
      spending,
      left: income - spending,
      repaymentShare: income > 0 ? Math.round((repayments / income) * 100) : null,
    },
  };
}
