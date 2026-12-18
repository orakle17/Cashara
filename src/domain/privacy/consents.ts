/**
 * How each consent is shown on Settings → Your consents. Pure, so the wording is tested.
 */
import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";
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

const DISPUTE_NOT_SENT = ["submitted", "preparing_letter"];

export function consentView(
  c: ConsentRow,
  m: Messages["consentsScreen"] = en.consentsScreen,
): ConsentView {
  const current = !c.withdrawnAt;
  const base = {
    id: c.id,
    type: c.type,
    title: m.titles[c.type],
    current,
    wordingVersion: c.wordingVersion,
    wordingText: c.wordingText,
    status: current
      ? say(m.onSince, { date: formatDate(c.grantedAt) })
      : say(m.withdrawnOn, { date: formatDate(c.withdrawnAt as string) }),
  };
  switch (c.type) {
    case "credit_report_pull":
      return {
        ...base,
        about: m.aboutReport,
        canWithdraw: current,
        withdrawExplain: m.withdrawReport,
        cannotWithdraw: null,
      };
    case "pilot_report_share":
      return {
        ...base,
        about: m.aboutPilot,
        canWithdraw: current,
        withdrawExplain: m.withdrawPilot,
        cannotWithdraw: null,
      };
    case "dispute_to_crc": {
      const d = c.dispute;
      const notSent = !!d && DISPUTE_NOT_SENT.includes(d.status);
      const about = d ? say(m.aboutDispute, { record: d.record }) : m.aboutDisputeAny;
      if (current && !notSent) {
        return {
          ...base,
          status: d?.sentAt ? say(m.sentOn, { date: formatDate(d.sentAt) }) : base.status,
          about,
          canWithdraw: false,
          withdrawExplain: null,
          cannotWithdraw: m.disputeSent,
        };
      }
      return {
        ...base,
        about,
        canWithdraw: current && notSent,
        withdrawExplain: m.withdrawDispute,
        cannotWithdraw: null,
      };
    }
    default:
      return {
        ...base,
        about:
          c.type === "preapproval_check"
            ? m.aboutCheck
            : c.type === "partner_referral"
              ? m.aboutReferral
              : m.aboutMarketing,
        canWithdraw: current,
        withdrawExplain: m.withdrawOther,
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
