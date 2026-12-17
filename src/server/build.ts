import "server-only";
import type { BuildOffer } from "@/components/build/BuildView";
import { checkFit, type FitProfile } from "@/domain/offers/eligibility";
import { costFor, type OfferProduct } from "@/domain/offers/match";

/**
 * The credit builder (the first live one) and starter offers for the Build tab. Starters are
 * only products the team has confirmed report to CRC every month, that the person fits now.
 */
export function buildOffers(
  products: OfferProduct[],
  profile: FitProfile,
): { builder: BuildOffer | null; starters: BuildOffer[] } {
  const priced = products.flatMap((product) => {
    const amount = product.pricing.kind === "loan" ? product.pricing.minAmount : 0;
    const p = costFor(product, amount, null);
    return p ? [{ product, cost: p.cost, fit: checkFit(product.rules, profile) }] : [];
  });
  const builder = priced.find((o) => o.product.pricing.kind === "builder") ?? null;
  const starters = priced
    .filter(
      (o) =>
        o.product.pricing.kind !== "builder" && o.product.reportsToCrc && o.fit.label !== "not_yet",
    )
    .sort((a, b) => a.cost.total - b.cost.total)
    .slice(0, 3);
  return { builder, starters };
}
