import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";

/**
 * A lender's own check (pre-approval). Its answer is a likelihood from the lender, never an
 * approval, and is used for 30 days. Everything sent is listed before the person agrees.
 */
export type CheckOutcome = "likely" | "unlikely" | "not_available";

export const CHECK_DAYS = 30;

export function isFresh(checkedAt: string, now: Date = new Date()): boolean {
  return now.getTime() - Date.parse(checkedAt) < CHECK_DAYS * 24 * 60 * 60 * 1000;
}

type CheckWords = Messages["offerWords"]["check"];

export function checkLabel(
  outcome: CheckOutcome,
  partner: string,
  m: CheckWords = en.offerWords.check,
): { label: string; explain: string } {
  const key = outcome === "not_available" ? "notAvailable" : outcome;
  return { label: say(m[key], { partner }), explain: say(m[`${key}Explain`], { partner }) };
}

export type ShowsOnReport = "no" | "yes" | "unknown";

export function showsOnReportText(
  value: ShowsOnReport,
  partner: string,
  m: CheckWords = en.offerWords.check,
): string {
  return say(value === "no" ? m.showsNo : value === "yes" ? m.showsYes : m.showsUnknown, {
    partner,
  });
}

/** What's sent to the lender for its check, in plain words, for the consent screen. */
export function checkSends(
  needsId: boolean,
  idName: string,
  m: CheckWords = en.offerWords.check,
): string[] {
  return [
    m.sendsName,
    m.sendsSummary,
    m.sendsAmount,
    ...(needsId ? [say(m.sendsId, { id: idName })] : []),
  ];
}
