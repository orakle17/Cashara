"use server";

import { redirect } from "next/navigation";
import { CURRENT_HANDOFF_CONSENT, handoffConsentText } from "@/content/legal";
import { costFor, matchOffers, type Offer } from "@/domain/offers/match";
import { fitProfile, type FitProfile } from "@/domain/offers/eligibility";
import {
  CATEGORY_SEARCH,
  isOfferCategory,
  readSearch,
  type OfferSearch,
  type SearchErrors,
} from "@/domain/offers/search";
import { isGoalCategory } from "@/domain/tips/goals";
import { getAdapters, getConfig } from "@/server/adapters";
import { loadProducts } from "@/server/offers";
import { loadLatestReport } from "@/server/reports";
import { consentContext } from "@/server/request-info";
import { findSampleUser, loadSampleReport } from "@/server/sample-users";
import { requireUser } from "@/server/session";
import { createAdminClient } from "@/server/supabase/admin";
import { createUserClient } from "@/server/supabase/server";
import { readAuthEnv } from "@/server/supabase/env";
import { rebuildTips } from "@/server/tips";

export interface SearchState {
  values: Record<string, string>;
  errors?: SearchErrors;
  error?: string;
  results?: {
    search: OfferSearch;
    offers: Offer[];
    outsideAmount: number;
    fixFirst: { text: string; href: string } | null;
  };
}

/** One thing worth doing before applying, if there is one, with where to do it. */
function fixFirst(p: FitProfile, hrefs: { tips: string; disputes: string }) {
  if (p.unpaidAccounts > 0)
    return {
      text: "Getting your unpaid account back on track could improve your chances.",
      href: hrefs.tips,
    };
  if (p.recordsToCheck > 0)
    return {
      text: "Disputing the record that doesn't look like yours could improve your chances.",
      href: hrefs.disputes,
    };
  if (p.late12m > 0)
    return {
      text: "A few more months of on-time payments could improve your chances.",
      href: hrefs.tips,
    };
  return null;
}

/**
 * Runs a search. Take-home pay and spending are used here and then forgotten: they're not
 * stored, and not sent anywhere. For a signed-in person, the search (category, purpose,
 * amount, term) is kept for "Recent searches". Example people's searches aren't kept.
 */
export async function searchOffers(
  ctx: { category: string; sample: string | null },
  _prev: SearchState,
  form: FormData,
): Promise<SearchState> {
  const values = Object.fromEntries(
    ["purpose", "amount", "otherAmount", "term", "takeHome", "spending"].map((k) => [
      k,
      String(form.get(k) ?? ""),
    ]),
  );
  if (!isOfferCategory(ctx.category))
    return { values, error: "That category doesn't exist. Go back and choose another." };
  const read = readSearch(ctx.category, values);
  if (!read.ok)
    return {
      values,
      errors: read.errors,
      error: "Some answers need a look. They're marked below.",
    };

  let profile: FitProfile;
  let products;
  let hrefs;
  if (ctx.sample) {
    const user = findSampleUser(ctx.sample);
    if (!user) return { values, error: "That example doesn't exist." };
    const result = await loadSampleReport(user);
    profile = fitProfile(result.status === "found" ? result.report : null);
    // Examples use the example products, read without signing in.
    products = readAuthEnv()
      ? await loadProducts(createAdminClient(), { category: ctx.category })
      : [];
    hrefs = {
      tips: `/examples/${user.slug}/tips`,
      disputes: `/examples/${user.slug}/report?tab=disputes`,
    };
  } else {
    const user = await requireUser();
    const supabase = await createUserClient();
    const stored = await loadLatestReport(supabase, user.id);
    profile = fitProfile(stored?.status === "found" ? stored.report : null);
    products = await loadProducts(supabase, { category: ctx.category });
    await supabase.from("offer_searches").insert({
      user_id: user.id,
      category: read.search.category,
      purpose: read.search.purpose,
      amount: read.search.amount,
      term_months: read.search.termMonths,
    });
    hrefs = { tips: "/tips", disputes: "/report?tab=disputes" };
  }
  const { offers, outsideAmount } = matchOffers(products, read.search, profile);
  return {
    values,
    results: { search: read.search, offers, outsideAmount, fixFirst: fixFirst(profile, hrefs) },
  };
}

/**
 * "Continue to [partner]": records the one-tap consent naming the partner and the hand-off
 * together (public.start_handoff), then sends the person to the partner's site with only the
 * reference number.
 */
export async function goToPartner(
  productId: string,
  amount: number,
  term: number | null,
): Promise<void> {
  await requireUser();
  if (!getConfig().features.offers) redirect("/offers");
  const supabase = await createUserClient();
  const [product] = await loadProducts(supabase, { id: productId });
  if (!product?.applyUrl) redirect("/offers?problem=unavailable");
  const priced = costFor(product, amount, term);
  if (!priced) redirect("/offers?problem=unavailable");
  const partner = product.partner.name;
  const wording = handoffConsentText({ partner, product: product.name });
  const { ip, device } = await consentContext();
  const { data: reference, error } = await supabase.rpc("start_handoff", {
    p_product_id: product.id,
    p_amount: priced.cost.amount,
    p_term_months: priced.cost.termMonths,
    p_monthly: priced.cost.monthly,
    p_total_cost: priced.cost.total,
    p_wording_version: CURRENT_HANDOFF_CONSENT,
    p_wording_text: wording,
    p_ip: ip,
    p_device: device,
  });
  if (error?.code === "P0429") redirect("/offers?problem=too_many");
  if (error || !reference) redirect("/offers?problem=handoff");
  // The consent the hand-off was recorded with, as stored.
  const { data: handoff } = await supabase
    .from("referrals")
    .select("consent_id")
    .eq("reference", reference)
    .maybeSingle();
  const { data: consent } = handoff
    ? await supabase
        .from("consents")
        .select("id, wording_version, granted_at, withdrawn_at, partner_id")
        .eq("id", handoff.consent_id)
        .maybeSingle()
    : { data: null };
  if (!consent) redirect("/offers?problem=handoff");
  const url = await getAdapters().offers.handoffUrl({
    consent: {
      id: consent.id,
      type: "partner_referral",
      wordingVersion: consent.wording_version,
      grantedAt: consent.granted_at,
      withdrawnAt: consent.withdrawn_at,
      partnerId: consent.partner_id ?? undefined,
    },
    partnerId: product.partner.id,
    reference,
    applyUrlTemplate: product.applyUrl,
  });
  redirect(url);
}

/** "Make this my goal" on a "Not yet" offer: the goal changes the tips. */
export async function makeGoal(category: string): Promise<void> {
  const user = await requireUser();
  if (!isGoalCategory(category) || !CATEGORY_SEARCH[category as keyof typeof CATEGORY_SEARCH])
    redirect("/offers");
  const admin = createAdminClient();
  await admin.from("goals").update({ active: false }).eq("user_id", user.id).eq("active", true);
  await admin.from("goals").insert({ user_id: user.id, category, active: true });
  await rebuildTips(admin, user.id).catch(() => undefined);
  redirect("/tips");
}
