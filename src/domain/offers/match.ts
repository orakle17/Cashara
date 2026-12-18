/** Turns products and a search into the offers shown, with costs and fit labels, best first. */
import {
  builderCost,
  lendsAmount,
  loanCost,
  nearestTerm,
  planCost,
  type OfferCost,
  type Pricing,
} from "./cost";
import {
  checkFit,
  FIT_ORDER,
  type EligibilityRules,
  type Fit,
  type FitProfile,
} from "./eligibility";
import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";
import type { OfferSearch } from "./search";

export interface OfferProduct {
  id: string;
  name: string;
  description: string | null;
  category: string;
  partner: { id: string; name: string; licenceNumber: string | null; regulator: string | null };
  pricing: Pricing;
  rules: EligibilityRules;
  isExample: boolean;
  /** The partner confirmed it reports every month to CRC: it builds a credit record. */
  reportsToCrc?: boolean;
  /** The lender offers its own check (pre-approval). */
  preapproval?: { needsId: boolean; showsOnReport: "no" | "yes" | "unknown" } | null;
}

export interface Offer {
  product: OfferProduct;
  /** The lender's own answer, within the last 30 days: shown in place of our estimate. */
  check?: {
    outcome: "likely" | "unlikely" | "not_available";
    checkedAt: string;
    isExample: boolean;
  } | null;
  cost: OfferCost;
  fit: Fit;
  /** Set when the term shown isn't the one asked for. */
  termNote: string | null;
  /** "This would leave you about ₦X a month after essentials", when pay and spending are given. */
  leftEachMonth: number | null;
}

export type SortBy = "fit" | "total" | "monthly";

export function costFor(
  product: OfferProduct,
  amount: number,
  termMonths: number | null,
  m: Messages["offerWords"] = en.offerWords,
): { cost: OfferCost; termNote: string | null } | null {
  const p = product.pricing;
  if (p.kind === "plan") return { cost: planCost(p), termNote: null };
  if (p.kind === "builder") return { cost: builderCost(p), termNote: null };
  if (!lendsAmount(p, amount)) return null;
  const term = nearestTerm(p, termMonths ?? p.maxTerm);
  return {
    cost: loanCost(p, amount, term),
    termNote:
      termMonths !== null && term !== termMonths
        ? say(m.termNote, {
            partner: product.partner.name.replace(/\s*\(example\)$/, ""),
            min: p.minTerm,
            max: p.maxTerm,
            term,
          })
        : null,
  };
}

export function matchOffers(
  products: OfferProduct[],
  search: OfferSearch,
  profile: FitProfile,
  sortBy: SortBy = "fit",
  m: Messages["offerWords"] = en.offerWords,
): { offers: Offer[]; outsideAmount: number } {
  let outsideAmount = 0;
  const offers: Offer[] = [];
  for (const product of products) {
    if (product.category !== search.category) continue;
    const priced = costFor(product, search.amount, search.termMonths, m);
    if (!priced) {
      outsideAmount++;
      continue;
    }
    const left =
      search.takeHome !== null && search.spending !== null
        ? search.takeHome - search.spending - priced.cost.monthly
        : null;
    offers.push({
      product,
      cost: priced.cost,
      termNote: priced.termNote,
      fit: checkFit(product.rules, profile, m),
      leftEachMonth: left,
    });
  }
  return { offers: sortOffers(offers, sortBy, search), outsideAmount };
}

export function sortOffers(
  offers: Offer[],
  sortBy: SortBy,
  search?: Pick<OfferSearch, "amount">,
): Offer[] {
  const fitRank = (o: Offer) => FIT_ORDER.indexOf(o.fit.label);
  // For plans, a price within the budget comes before one over it.
  const overBudget = (o: Offer) =>
    search && o.product.pricing.kind === "plan" && o.cost.amount > search.amount ? 1 : 0;
  const key: Record<SortBy, (o: Offer) => number[]> = {
    fit: (o) => [fitRank(o), overBudget(o), o.cost.total],
    total: (o) => [o.cost.total],
    monthly: (o) => [o.cost.monthly],
  };
  return [...offers].sort((a, b) => {
    const ka = key[sortBy](a);
    const kb = key[sortBy](b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return (ka[i] ?? 0) - (kb[i] ?? 0);
    return 0;
  });
}

export interface GoalPreview {
  category: OfferSearch["category"];
  offers: number;
  /** Lowest total for a typical search in this category, and that search. */
  lowestTotal: number | null;
  amount: number;
  termMonths: number | null;
  examples: boolean;
}

/** "Your goal" on the Offers tab: how many offers, and the lowest total for a typical amount. */
export function goalPreview(
  products: OfferProduct[],
  category: OfferSearch["category"],
  typical: { amount: number; termMonths: number | null },
): GoalPreview {
  const inCategory = products.filter((p) => p.category === category);
  const totals = inCategory
    .map((p) => costFor(p, typical.amount, typical.termMonths)?.cost.total)
    .filter((t): t is number => t !== undefined);
  return {
    category,
    offers: inCategory.length,
    lowestTotal: totals.length ? Math.min(...totals) : null,
    amount: typical.amount,
    termMonths: typical.termMonths,
    examples: inCategory.length > 0 && inCategory.every((p) => p.isExample),
  };
}
