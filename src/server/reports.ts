import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  bandForScore,
  type AccountStatus,
  type AccountType,
  type CreditReport,
  type EnquiryPurpose,
  type MonthStatus,
} from "@/domain/credit";
import type { BureauResult } from "@/server/adapters/bureau/types";
import { encryptReport, toByteaHex } from "@/server/security/report-encryption";
import type { Database } from "@/server/supabase/database.types";
import { reportFromRows, type StoredReport } from "./report-rows";

type Client = SupabaseClient<Database>;

/** Saves a bureau result: the report (raw copy encrypted), its accounts, searches and score. */
export async function saveBureauResult(
  admin: Client,
  userId: string,
  result: BureauResult,
  encryptionKey: string,
  /** "pilot_import" for a report the person shared and the team typed in. */
  source: "bureau" | "pilot_import" = "bureau",
): Promise<string> {
  const isFound = result.status === "found";
  const report = isFound ? result.report : null;
  const { data: row, error } = await admin
    .from("credit_reports")
    .insert({
      user_id: userId,
      bureau: "CRC",
      file_status: isFound ? "found" : "no_file",
      pulled_at: report
        ? report.pulledAt
        : result.status === "no_file"
          ? result.checkedAt
          : new Date().toISOString(),
      score: report?.score ?? null,
      score_band: report ? bandForScore(report.score) : null,
      raw_report_encrypted: toByteaHex(
        encryptReport(isFound ? result.report : result, encryptionKey),
      ),
      consent_id: isFound ? result.report.consentId : result.consentId,
      source,
    })
    .select("id")
    .single();
  if (error || !row) throw new Error("Couldn't save the credit report");
  if (!report) return row.id;

  const reportId = row.id;
  const inserts = await Promise.all([
    report.accounts.length
      ? admin.from("report_accounts").insert(
          report.accounts.map((a) => ({
            user_id: userId,
            report_id: reportId,
            account_type: a.accountType,
            lender_name: a.lenderName,
            status: a.status,
            balance: a.balance,
            original_amount: a.originalAmount,
            opened_on: a.openedOn,
            closed_on: a.closedOn,
            payments_on_time: a.paymentsOnTime,
            payments_late: a.paymentsLate,
            last_late_date: a.lastLateDate,
            monthly_history: a.monthlyHistory,
            name_matches: a.detailsMatch.name,
            address_matches: a.detailsMatch.address,
            phone_matches: a.detailsMatch.phone,
          })),
        )
      : { error: null },
    report.enquiries.length
      ? admin.from("report_enquiries").insert(
          report.enquiries.map((e) => ({
            user_id: userId,
            report_id: reportId,
            lender_name: e.lenderName,
            enquiry_date: e.enquiryDate,
            purpose: e.purpose,
          })),
        )
      : { error: null },
    admin.from("score_history").insert(
      report.scoreHistory.map((p, i) => ({
        user_id: userId,
        // Only the newest point comes from this pull; earlier ones are the bureau's history.
        report_id: i === report.scoreHistory.length - 1 ? reportId : null,
        score: p.score,
        recorded_at: p.recordedAt,
      })),
    ),
  ]);
  if (inserts.some((r) => r.error)) throw new Error("Couldn't save the credit report details");
  return reportId;
}

/** The person's newest report, read with their own session (row-level security applies). */
export async function loadLatestReport(
  client: Client,
  userId: string,
): Promise<StoredReport | null> {
  const { data: row } = await client
    .from("credit_reports")
    .select("id, file_status, pulled_at, score, consent_id")
    .eq("user_id", userId)
    .order("pulled_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!row) return null;
  if (row.file_status !== "found" || row.score === null) {
    return { status: "no_file", checkedAt: row.pulled_at };
  }
  const [accounts, enquiries, history] = await Promise.all([
    client.from("report_accounts").select("*").eq("report_id", row.id),
    client.from("report_enquiries").select("*").eq("report_id", row.id),
    client
      .from("score_history")
      .select("score, recorded_at")
      .eq("user_id", userId)
      .order("recorded_at"),
  ]);
  return reportFromRows(row, accounts.data ?? [], enquiries.data ?? [], history.data ?? []);
}

export type { AccountStatus, AccountType, CreditReport, EnquiryPurpose, MonthStatus };
