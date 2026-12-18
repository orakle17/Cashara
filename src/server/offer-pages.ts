import "server-only";
import { checkFit, fitProfile, type Fit, type FitProfile } from "@/domain/offers/eligibility";
import { costFor, type OfferProduct } from "@/domain/offers/match";
import type { OfferCost } from "@/domain/offers/cost";
import { getMessages } from "@/server/i18n";
import { loadProducts } from "@/server/offers";
import { findSampleUser, loadSampleReport } from "@/server/sample-users";
import { createAdminClient } from "@/server/supabase/admin";
import { readAuthEnv } from "@/server/supabase/env";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/server/supabase/database.types";

/** One product's cost and fit for an amount and term (from the results' links). */
export async function productFor(
  client: SupabaseClient<Database>,
  id: string,
  profile: FitProfile,
  query: { amount?: string; term?: string },
): Promise<{
  product: OfferProduct & { applyUrl: string | null };
  cost: OfferCost;
  fit: Fit;
  amount: number;
  term: number | null;
} | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [product] = await loadProducts(client, { id });
  if (!product) return null;
  const amount = Number(query.amount);
  const term = query.term ? Number(query.term) : null;
  const wanted =
    Number.isFinite(amount) && amount > 0
      ? amount
      : product.pricing.kind === "loan"
        ? product.pricing.minAmount
        : product.pricing.kind === "builder"
          ? product.pricing.locked
          : product.pricing.price;
  const words = (await getMessages()).offerWords;
  const priced = costFor(product, wanted, term && Number.isInteger(term) ? term : null, words);
  if (!priced) return null;
  return {
    product,
    cost: priced.cost,
    fit: checkFit(product.rules, profile, words),
    amount: wanted,
    term,
  };
}

/** An example person's report profile, and a client that can read the example products. */
export async function exampleContext(slug: string) {
  const user = findSampleUser(slug);
  if (!user || !readAuthEnv()) return null;
  const result = await loadSampleReport(user);
  return {
    user,
    profile: fitProfile(result.status === "found" ? result.report : null),
    client: createAdminClient(),
  };
}
