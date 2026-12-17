/**
 * What an offer costs, worked out from the product's numbers, never typed in. Every offer shows
 * the total you'll pay (principle 5). Amounts are whole naira.
 */

export type Pricing =
  | { kind: "plan"; price: number; deposit: number; monthly: number; termMonths: number }
  | {
      kind: "loan";
      minAmount: number;
      maxAmount: number;
      minTerm: number;
      maxTerm: number;
      /** Interest each month, as a percentage. */
      monthlyRatePct: number;
      /**
       * How the lender charges it: "flat" on the full amount every month, or "reducing" on
       * what's still owed (the usual way for car loans and mortgages).
       */
      interestMethod: "flat" | "reducing";
      /** Taken once at the start. */
      upfrontFeePct: number;
    };

export interface OfferCost {
  /** What you get: the loan amount, or the price of the item. */
  amount: number;
  deposit: number;
  upfrontFee: number;
  monthly: number;
  termMonths: number;
  /** Everything you pay: deposit + fee + every monthly payment. */
  total: number;
  /** How much more than the amount you pay in total. */
  costOfCredit: number;
}

function check(n: number, name: string) {
  if (!Number.isFinite(n) || n < 0) throw new RangeError(`${name} must be zero or more`);
}

export function planCost(p: Extract<Pricing, { kind: "plan" }>): OfferCost {
  [p.price, p.deposit, p.monthly].forEach((n, i) => check(n, ["price", "deposit", "monthly"][i]!));
  if (!Number.isInteger(p.termMonths) || p.termMonths < 1)
    throw new RangeError("term must be whole months");
  const total = p.deposit + p.monthly * p.termMonths;
  return {
    amount: p.price,
    deposit: p.deposit,
    upfrontFee: 0,
    monthly: p.monthly,
    termMonths: p.termMonths,
    total,
    costOfCredit: Math.max(0, total - p.price),
  };
}

/** A loan's cost for an amount and term inside the product's limits, the lender's way. */
export function loanCost(
  p: Extract<Pricing, { kind: "loan" }>,
  amount: number,
  termMonths: number,
): OfferCost {
  check(amount, "amount");
  check(p.monthlyRatePct, "rate");
  check(p.upfrontFeePct, "fee");
  if (!Number.isInteger(termMonths) || termMonths < 1)
    throw new RangeError("term must be whole months");
  const upfrontFee = Math.round((amount * p.upfrontFeePct) / 100);
  const r = p.monthlyRatePct / 100;
  // Monthly payments round up to the naira, so the total is exactly what's paid.
  let monthly: number;
  if (p.interestMethod === "reducing" && r > 0) {
    // Equal monthly payments; each month's interest is on what's still owed.
    monthly = Math.ceil((amount * r) / (1 - Math.pow(1 + r, -termMonths)));
  } else {
    const interest = Math.round(amount * r * termMonths);
    monthly = Math.ceil((amount + interest) / termMonths);
  }
  const total = upfrontFee + monthly * termMonths;
  return {
    amount,
    deposit: 0,
    upfrontFee,
    monthly,
    termMonths,
    total,
    costOfCredit: total - amount,
  };
}

/** The term to show for a loan: the one asked for, or the nearest the lender offers. */
export function nearestTerm(p: Extract<Pricing, { kind: "loan" }>, wanted: number): number {
  return Math.min(Math.max(wanted, p.minTerm), p.maxTerm);
}

export function lendsAmount(p: Extract<Pricing, { kind: "loan" }>, amount: number): boolean {
  return amount >= p.minAmount && amount <= p.maxAmount;
}
