/** Turns products and a search into the offers shown, with costs and fit labels, best first. */
import { lendsAmount, loanCost, nearestTerm, planCost, type OfferCost, type Pricing } from "./cost";
import {
  checkFit,
  FIT_ORDER,
  type EligibilityRules,
  type Fit,
  type FitProfile,
} from "./eligibility";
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
}

export interface Offer {
  product: OfferProduct;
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
): { cost: OfferCost; termNote: string | null } | null {
  const p = product.pricing;
  if (p.kind === "plan") return { cost: planCost(p), termNote: null };
  if (!lendsAmount(p, amount)) return null;
  const term = nearestTerm(p, termMonths ?? p.maxTerm);
  return {
    cost: loanCost(p, amount, term),
    termNote:
      termMonths !== null && term !== termMonths
        ? `${product.partner.name.replace(/\s*\(example\)$/, "")} lends over ${p.minTerm} to ${p.maxTerm} months, so this shows ${term}.`
        : null,
  };
}

export function matchOffers(
  products: OfferProduct[],
  search: OfferSearch,
  profile: FitProfile,
  sortBy: SortBy = "fit",
): { offers: Offer[]; outsideAmount: number } {
  let outsideAmount = 0;
  const offers: Offer[] = [];
  for (const product of products) {
    if (product.category !== search.category) continue;
    const priced = costFor(product, search.amount, search.termMonths);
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
      fit: checkFit(product.rules, profile),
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
