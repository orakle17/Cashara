import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Pricing } from "@/domain/offers/cost";
import { parseRules } from "@/domain/offers/eligibility";
import { isHandoffStatus, type HandoffStatus } from "@/domain/offers/handoff";
import type { OfferProduct } from "@/domain/offers/match";
import { goalPreview, type GoalPreview } from "@/domain/offers/match";
import { CATEGORY_SEARCH, isOfferCategory, type OfferCategory } from "@/domain/offers/search";
import { getConfig } from "@/server/adapters";
import type { Database } from "@/server/supabase/database.types";

type Client = SupabaseClient<Database>;
type ProductRow = Database["public"]["Tables"]["products"]["Row"];
type PartnerRow = Database["public"]["Tables"]["partners"]["Row"];

export function toOfferProduct(row: ProductRow, partner: PartnerRow): OfferProduct | null {
  const pricing: Pricing | null =
    row.pricing === "builder" &&
    row.amount !== null &&
    row.monthly !== null &&
    row.term_months !== null
      ? {
          kind: "builder",
          locked: Number(row.amount),
          monthly: Number(row.monthly),
          termMonths: row.term_months,
          fee: Number(row.fee_amount),
        }
      : row.pricing === "plan" &&
          row.amount !== null &&
          row.monthly !== null &&
          row.term_months !== null
        ? {
            kind: "plan",
            price: Number(row.amount),
            deposit: Number(row.deposit),
            monthly: Number(row.monthly),
            termMonths: row.term_months,
          }
        : row.pricing === "loan" &&
            row.min_amount !== null &&
            row.max_amount !== null &&
            row.min_term !== null &&
            row.max_term !== null &&
            row.monthly_rate_pct !== null
          ? {
              kind: "loan",
              minAmount: Number(row.min_amount),
              maxAmount: Number(row.max_amount),
              minTerm: row.min_term,
              maxTerm: row.max_term,
              monthlyRatePct: Number(row.monthly_rate_pct),
              upfrontFeePct: Number(row.upfront_fee_pct),
              interestMethod: row.interest_method === "reducing" ? "reducing" : "flat",
            }
          : null;
  if (!pricing) return null;
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    partner: {
      id: partner.id,
      name: partner.name,
      licenceNumber: partner.licence_number,
      regulator: partner.regulator,
    },
    pricing,
    rules: parseRules(row.rules),
    isExample: row.is_example || partner.is_example,
    reportsToCrc: row.reports_to_crc,
    preapproval: row.preapproval
      ? {
          needsId: row.preapproval_needs_id,
          showsOnReport:
            row.check_shows_on_report === "no" || row.check_shows_on_report === "yes"
              ? row.check_shows_on_report
              : "unknown",
        }
      : null,
  };
}

/**
 * Active products whose partner is showing. The live app never shows examples (principle 7:
 * nothing made up reaches real people as if it were real).
 */
export async function loadProducts(
  client: Client,
  filter: { category?: OfferCategory; id?: string } = {},
): Promise<Array<OfferProduct & { applyUrl: string | null }>> {
  let query = client
    .from("products")
    .select("*")
    .eq("active", true)
    .order("created_at", { ascending: false });
  if (filter.category) query = query.eq("category", filter.category);
  if (filter.id) query = query.eq("id", filter.id);
  const { data: rows } = await query;
  if (!rows?.length) return [];
  const { data: partners } = await client
    .from("partners")
    .select("*")
    .in("id", [...new Set(rows.map((r) => r.partner_id))]);
  const byId = new Map((partners ?? []).map((p) => [p.id, p]));
  const live = getConfig().environment === "live";
  return rows.flatMap((row) => {
    const partner = byId.get(row.partner_id);
    if (!partner || !["example", "active"].includes(partner.status)) return [];
    const product = toOfferProduct(row, partner);
    if (!product || (live && product.isExample)) return [];
    return [{ ...product, applyUrl: row.apply_url }];
  });
}

export interface RecentSearch {
  id: string;
  category: OfferCategory;
  purpose: string;
  amount: number | null;
  termMonths: number | null;
}

export async function loadRecentSearches(client: Client, limit = 3): Promise<RecentSearch[]> {
  const { data } = await client
    .from("offer_searches")
    .select("id, category, purpose, amount, term_months, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).flatMap((s) =>
    isOfferCategory(s.category)
      ? [
          {
            id: s.id,
            category: s.category,
            purpose: s.purpose,
            amount: s.amount === null ? null : Number(s.amount),
            termMonths: s.term_months,
          },
        ]
      : [],
  );
}

export interface Application {
  id: string;
  reference: string;
  status: HandoffStatus;
  partner: string;
  product: string;
  amount: number | null;
  total: number | null;
  wentAt: string;
  consentId: string;
}

/** The person's hand-offs to partners, newest first. */
export async function loadApplications(client: Client): Promise<Application[]> {
  const { data: rows } = await client
    .from("referrals")
    .select("id, reference, status, product_id, amount, total_cost, created_at, consent_id")
    .order("created_at", { ascending: false });
  if (!rows?.length) return [];
  const { data: products } = await client
    .from("products")
    .select("id, name, partner_id")
    .in(
      "id",
      rows.map((r) => r.product_id),
    );
  const { data: partners } = await client
    .from("partners")
    .select("id, name")
    .in(
      "id",
      (products ?? []).map((p) => p.partner_id),
    );
  const productBy = new Map((products ?? []).map((p) => [p.id, p]));
  const partnerBy = new Map((partners ?? []).map((p) => [p.id, p.name]));
  return rows.flatMap((r) => {
    if (!isHandoffStatus(r.status) || !r.reference) return [];
    const product = productBy.get(r.product_id);
    return [
      {
        id: r.id,
        reference: r.reference,
        status: r.status,
        partner: (product && partnerBy.get(product.partner_id)) ?? "The lender",
        product: product?.name ?? "An offer",
        amount: r.amount === null ? null : Number(r.amount),
        total: r.total_cost === null ? null : Number(r.total_cost),
        wentAt: r.created_at,
        consentId: r.consent_id,
      },
    ];
  });
}

/** "Your goal" and "Latest from partners" on the Offers tab. */
export function homeExtras(
  products: OfferProduct[],
  goal: string | null,
): {
  goal: GoalPreview | null;
  latest: Array<{
    id: string;
    name: string;
    description: string | null;
    category: OfferCategory;
    isExample: boolean;
  }>;
} {
  const preview =
    goal && isOfferCategory(goal)
      ? goalPreview(products, goal, {
          amount: CATEGORY_SEARCH[goal].amounts[1] ?? CATEGORY_SEARCH[goal].amounts[0]!,
          termMonths: CATEGORY_SEARCH[goal].plans ? null : (CATEGORY_SEARCH[goal].terms[1] ?? null),
        })
      : null;
  const latest = products
    .filter((p) => isOfferCategory(p.category))
    .slice(0, 2)
    .map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      category: p.category as OfferCategory,
      isExample: p.isExample,
    }));
  return { goal: preview, latest };
}
