import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { recordTitle } from "@/domain/disputes/record";
import { getMessages } from "@/server/i18n";
import {
  consentView,
  sortConsents,
  type ConsentRow,
  type ConsentType,
  type ConsentView,
} from "@/domain/privacy/consents";
import { buildExport, type DataExport } from "@/domain/privacy/export";
import { loadRecords } from "@/server/disputes";
import type { Database } from "@/server/supabase/database.types";

type Client = SupabaseClient<Database>;

/** The person's consents for Settings, read with their own session. */
export async function loadConsentViews(client: Client): Promise<ConsentView[]> {
  const [{ data: consents }, { data: disputes }] = await Promise.all([
    client
      .from("consents")
      .select("id, type, wording_version, wording_text, granted_at, withdrawn_at"),
    client.from("disputes").select("id, consent_id, status, report_account_id, report_enquiry_id"),
  ]);
  const m = await getMessages();
  const disputeIds = (disputes ?? []).map((d) => d.id);
  const [{ data: sentSteps }, records] = await Promise.all([
    disputeIds.length
      ? client
          .from("dispute_events")
          .select("dispute_id, created_at")
          .eq("status", "sent_to_bureau")
          .in("dispute_id", disputeIds)
      : { data: [] as Array<{ dispute_id: string; created_at: string }> },
    loadRecords(
      client,
      (disputes ?? []).flatMap((d) => (d.report_account_id ? [d.report_account_id] : [])),
      (disputes ?? []).flatMap((d) => (d.report_enquiry_id ? [d.report_enquiry_id] : [])),
    ),
  ]);
  const rows: ConsentRow[] = (consents ?? []).map((c) => {
    const d = (disputes ?? []).find((x) => x.consent_id === c.id);
    const record = d ? records.get(d.report_account_id ?? d.report_enquiry_id ?? "") : undefined;
    return {
      id: c.id,
      type: c.type as ConsentType,
      wordingVersion: c.wording_version,
      wordingText: c.wording_text,
      grantedAt: c.granted_at,
      withdrawnAt: c.withdrawn_at,
      dispute: d
        ? {
            status: d.status,
            record: record
              ? recordTitle(record, m.disputes, m.report).title
              : m.disputes.olderReport.toLowerCase(),
            sentAt: sentSteps?.find((e) => e.dispute_id === d.id)?.created_at ?? null,
          }
        : null,
    };
  });
  return sortConsents(rows).map((row) => consentView(row, m.consentsScreen));
}

/** Whether Cashara may still ask CRC for this person's report. */
export async function hasCurrentReportConsent(client: Client): Promise<boolean> {
  const { count } = await client
    .from("consents")
    .select("id", { count: "exact", head: true })
    .in("type", ["credit_report_pull", "pilot_report_share"])
    .is("withdrawn_at", null);
  return (count ?? 0) > 0;
}

/** Everything Cashara holds about the signed-in person, read with their own session. */
export async function buildDataExport(client: Client): Promise<DataExport> {
  const [
    profile,
    identityChecks,
    consents,
    reports,
    accounts,
    searches,
    scoreHistory,
    goals,
    tips,
    tipFeedback,
    disputes,
    disputeSteps,
    notifications,
    referrals,
    waitlist,
  ] = await Promise.all([
    client.from("profiles").select("*").maybeSingle(),
    client
      .from("identity_checks")
      .select("provider, status, id_type, id_last4, name_match, checked_at, created_at"),
    client.from("consents").select("*"),
    client
      .from("credit_reports")
      .select("id, bureau, file_status, pulled_at, score, score_band, consent_id, created_at"),
    client.from("report_accounts").select("*"),
    client.from("report_enquiries").select("*"),
    client.from("score_history").select("score, recorded_at"),
    client.from("goals").select("*"),
    client
      .from("tips")
      .select("title, detail, state, progress_current, progress_target, created_at"),
    client.from("tip_feedback").select("note, created_at"),
    client.from("disputes").select("*"),
    client.from("dispute_events").select("dispute_id, status, message, created_at"),
    client.from("notifications").select("type, title, body, read_at, created_at"),
    client.from("referrals").select("*"),
    client.from("credit_builder_waitlist").select("created_at, notified_at"),
  ]);
  const failed = [
    profile,
    identityChecks,
    consents,
    reports,
    accounts,
    searches,
    scoreHistory,
    goals,
    tips,
    tipFeedback,
    disputes,
    disputeSteps,
    notifications,
    referrals,
    waitlist,
  ].some((r) => r.error);
  if (failed) throw new Error("Couldn't gather the data");
  return buildExport({
    generatedAt: new Date().toISOString(),
    profile: profile.data,
    identityChecks: identityChecks.data ?? [],
    consents: consents.data ?? [],
    reports: reports.data ?? [],
    accounts: accounts.data ?? [],
    searches: searches.data ?? [],
    scoreHistory: scoreHistory.data ?? [],
    goals: goals.data ?? [],
    tips: tips.data ?? [],
    tipFeedback: tipFeedback.data ?? [],
    disputes: disputes.data ?? [],
    disputeSteps: disputeSteps.data ?? [],
    notifications: notifications.data ?? [],
    referrals: referrals.data ?? [],
    waitlist: waitlist.data ?? [],
  });
}
