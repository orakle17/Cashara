import {
  bandForScore,
  type AccountStatus,
  type AccountType,
  type CreditReport,
  type EnquiryPurpose,
  type MonthStatus,
} from "@/domain/credit";
import type { Database } from "@/server/supabase/database.types";

type Tables = Database["public"]["Tables"];

export type StoredReport =
  { status: "found"; report: CreditReport } | { status: "no_file"; checkedAt: string };

/** Turns stored rows back into the report shape the screens use. */
export function reportFromRows(
  row: Pick<Tables["credit_reports"]["Row"], "pulled_at" | "score" | "consent_id">,
  accounts: Tables["report_accounts"]["Row"][],
  enquiries: Tables["report_enquiries"]["Row"][],
  history: Pick<Tables["score_history"]["Row"], "score" | "recorded_at">[],
): StoredReport {
  if (row.score === null) return { status: "no_file", checkedAt: row.pulled_at };
  return {
    status: "found",
    report: {
      bureau: "CRC",
      pulledAt: row.pulled_at,
      score: row.score,
      scoreBand: bandForScore(row.score),
      consentId: row.consent_id,
      accounts: accounts.map((a) => ({
        id: a.id,
        accountType: a.account_type as AccountType,
        lenderName: a.lender_name,
        status: a.status as AccountStatus,
        balance: Number(a.balance),
        originalAmount: Number(a.original_amount),
        openedOn: a.opened_on ?? "",
        closedOn: a.closed_on,
        paymentsOnTime: a.payments_on_time,
        paymentsLate: a.payments_late,
        lastLateDate: a.last_late_date,
        monthlyHistory: a.monthly_history as MonthStatus[],
        detailsMatch: { name: a.name_matches, address: a.address_matches, phone: a.phone_matches },
      })),
      enquiries: enquiries.map((e) => ({
        id: e.id,
        lenderName: e.lender_name,
        enquiryDate: e.enquiry_date,
        purpose: (e.purpose ?? "other") as EnquiryPurpose,
      })),
      scoreHistory: [...history]
        .sort((a, b) => Date.parse(a.recorded_at) - Date.parse(b.recorded_at))
        .map((p) => ({ score: p.score, recordedAt: p.recorded_at })),
    },
  };
}
