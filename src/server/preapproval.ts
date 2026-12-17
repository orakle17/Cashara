import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isFresh, type CheckOutcome } from "@/domain/offers/preapproval";
import type { Database } from "@/server/supabase/database.types";

type Client = SupabaseClient<Database>;

export interface CheckResult {
  outcome: CheckOutcome;
  checkedAt: string;
  isExample: boolean;
}

/**
 * The person's latest lender check for each product, if it's under 30 days old and the
 * consent behind it hasn't been withdrawn. Read with their own session.
 */
export async function loadChecks(client: Client): Promise<Map<string, CheckResult>> {
  const { data: rows } = await client
    .from("preapproval_checks")
    .select("product_id, consent_id, outcome, checked_at, is_example")
    .order("checked_at", { ascending: false })
    .limit(200);
  if (!rows?.length) return new Map();
  const { data: withdrawn } = await client
    .from("consents")
    .select("id")
    .eq("type", "preapproval_check")
    .not("withdrawn_at", "is", null);
  const gone = new Set((withdrawn ?? []).map((c) => c.id));
  const latest = new Map<string, CheckResult>();
  for (const r of rows) {
    if (latest.has(r.product_id) || gone.has(r.consent_id) || !isFresh(r.checked_at)) continue;
    if (r.outcome !== "likely" && r.outcome !== "unlikely" && r.outcome !== "not_available")
      continue;
    latest.set(r.product_id, {
      outcome: r.outcome,
      checkedAt: r.checked_at,
      isExample: r.is_example,
    });
  }
  return latest;
}
