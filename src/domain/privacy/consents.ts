/**
 * How each consent is shown on Settings → Your consents. Pure, so the wording is tested.
 */
import { formatDate } from "@/lib/format";

export type ConsentType =
  | "credit_report_pull"
  | "partner_referral"
  | "marketing"
  | "dispute_to_crc"
  | "pilot_report_share"
  | "preapproval_check";

export interface ConsentRow {
  id: string;
  type: ConsentType;
  wordingVersion: string;
  wordingText: string;
  grantedAt: string;
  withdrawnAt: string | null;
  /** For dispute consents: the dispute's step and what it's about. */
  dispute?: { status: string; record: string; sentAt: string | null } | null;
}

export interface ConsentView {
  id: string;
  type: ConsentType;
  title: string;
  about: string;
  status: string;
  current: boolean;
  canWithdraw: boolean;
  /** Shown before the person confirms. */
  withdrawExplain: string | null;
  /** Why it can't be withdrawn, when it's current but can't be. */
  cannotWithdraw: string | null;
  wordingVersion: string;
  wordingText: string;
}

const TITLES: Record<ConsentType, string> = {
  credit_report_pull: "Getting your credit report from CRC",
  dispute_to_crc: "Sending a dispute to CRC",
  partner_referral: "Sharing with a partner",
  marketing: "Messages about Cashara",
  pilot_report_share: "Sharing the report you got from CRC",
  preapproval_check: "A lender's own check",
};

const DISPUTE_NOT_SENT = ["submitted", "preparing_letter"];

export function consentView(c: ConsentRow): ConsentView {
  const current = !c.withdrawnAt;
  const base = {
    id: c.id,
    type: c.type,
    title: TITLES[c.type],
    current,
    wordingVersion: c.wordingVersion,
    wordingText: c.wordingText,
    status: current
      ? `On since ${formatDate(c.grantedAt)}`
      : `Withdrawn on ${formatDate(c.withdrawnAt as string)}`,
  };
  switch (c.type) {
    case "credit_report_pull":
      return {
        ...base,
        about: "Lets Cashara ask CRC for your credit report, up to once a month.",
        canWithdraw: current,
        withdrawExplain:
          "Cashara will stop asking CRC for your report. We'll keep showing your last report, marked as no longer updated. To remove it, delete your account. You can turn this back on at any time.",
        cannotWithdraw: null,
      };
    case "pilot_report_share":
      return {
        ...base,
        about:
          "Lets Cashara read the report you uploaded, show it in the app and keep a locked copy.",
        canWithdraw: current,
        withdrawExplain:
          "We'll delete the copy of the file you uploaded and stop using it. If it's already in the app, we'll keep showing it, marked as no longer updated. To remove it, delete your account.",
        cannotWithdraw: null,
      };
    case "dispute_to_crc": {
      const d = c.dispute;
      const notSent = !!d && DISPUTE_NOT_SENT.includes(d.status);
      const about = d ? `About: ${d.record}.` : "About a record on your report.";
      if (current && !notSent) {
        return {
          ...base,
          status: d?.sentAt ? `Sent to CRC on ${formatDate(d.sentAt)}` : base.status,
          about,
          canWithdraw: false,
          withdrawExplain: null,
          cannotWithdraw:
            "This dispute is already with CRC, so it can't be taken back. CRC will finish checking it.",
        };
      }
      return {
        ...base,
        about,
        canWithdraw: current && notSent,
        withdrawExplain:
          "Your dispute will be withdrawn and nothing will be sent to CRC. You can start a new one later.",
        cannotWithdraw: null,
      };
    }
    default:
      return {
        ...base,
        about:
          c.type === "preapproval_check"
            ? "Let a lender check whether they're likely to accept you, using the details listed when you agreed."
            : c.type === "partner_referral"
              ? "Lets Cashara give a lender you went to a reference number, so they can tell us about your application."
              : "Lets Cashara send you messages about the app.",
        canWithdraw: current,
        withdrawExplain: "Cashara will stop doing this from now on.",
        cannotWithdraw: null,
      };
  }
}

/** Current consents first, newest first within each group. */
export function sortConsents<T extends Pick<ConsentRow, "grantedAt" | "withdrawnAt">>(
  rows: T[],
): T[] {
  return [...rows].sort(
    (a, b) =>
      Number(!b.withdrawnAt) - Number(!a.withdrawnAt) ||
      Date.parse(b.grantedAt) - Date.parse(a.grantedAt),
  );
}
