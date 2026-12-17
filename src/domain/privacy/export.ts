/**
 * "Download my data": everything Cashara holds about a person, as one file. Pure, so tests
 * can check it never carries a full identity number or the coded fingerprint (id_hash).
 */

export const EXPORT_VERSION = "data-export-v1";

/** Columns never included, even if a query returns them. */
const NEVER = new Set(["id_hash", "raw_report_encrypted", "user_id"]);

type Row = Record<string, unknown>;

export interface ExportInput {
  generatedAt: string;
  profile: Row | null;
  identityChecks: Row[];
  consents: Row[];
  reports: Row[];
  accounts: Row[];
  searches: Row[];
  scoreHistory: Row[];
  goals: Row[];
  tips: Row[];
  tipFeedback: Row[];
  disputes: Row[];
  disputeSteps: Row[];
  notifications: Row[];
  referrals: Row[];
  waitlist?: Row[];
}

function clean(rows: Row[]): Row[] {
  return rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !NEVER.has(k))));
}

export const EXPORT_SECTIONS = [
  ["profile", "Your profile"],
  ["identity_checks", "Identity checks"],
  ["consents", "Consents you gave"],
  ["credit_reports", "Credit reports"],
  ["report_accounts", "Accounts on your reports"],
  ["report_searches", "Lender searches on your reports"],
  ["score_history", "Score history"],
  ["goals", "Goals"],
  ["tips", "Tips"],
  ["tip_feedback", '"This isn\'t right" feedback'],
  ["disputes", "Disputes"],
  ["dispute_steps", "Dispute steps"],
  ["notifications", "Notifications"],
  ["referrals", "Lenders you went to"],
  ["credit_builder_waitlist", "Credit builder waiting list"],
] as const;

export type ExportSection = (typeof EXPORT_SECTIONS)[number][0];

export interface DataExport {
  about: string;
  version: string;
  generated_at: string;
  sections: Record<ExportSection, Row[]>;
}

export function buildExport(input: ExportInput): DataExport {
  return {
    about:
      "Everything Cashara holds about you. Your identity number is never stored in full: we keep only its last 4 digits. Notes the Cashara team writes while handling a dispute are not included.",
    version: EXPORT_VERSION,
    generated_at: input.generatedAt,
    sections: {
      profile: clean(input.profile ? [input.profile] : []),
      identity_checks: clean(input.identityChecks),
      consents: clean(input.consents),
      credit_reports: clean(input.reports),
      report_accounts: clean(input.accounts),
      report_searches: clean(input.searches),
      score_history: clean(input.scoreHistory),
      goals: clean(input.goals),
      tips: clean(input.tips),
      tip_feedback: clean(input.tipFeedback),
      disputes: clean(input.disputes),
      dispute_steps: clean(input.disputeSteps),
      notifications: clean(input.notifications),
      referrals: clean(input.referrals),
      credit_builder_waitlist: clean(input.waitlist ?? []),
    },
  };
}

/** "pulled_at" → "Pulled at", for the readable page. */
export function fieldLabel(key: string): string {
  const words = key.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function exportFileName(generatedAt: string): string {
  return `cashara-my-data-${generatedAt.slice(0, 10)}.json`;
}
