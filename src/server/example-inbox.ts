import "server-only";
import { createAdminClient } from "@/server/supabase/admin";

/** The latest mock text sent to this number in the last 15 minutes (test builds only). */
export async function latestExampleText(phone: string) {
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { data } = await createAdminClient()
    .from("example_sms_inbox")
    .select("body, created_at")
    .eq("phone", phone)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
}
