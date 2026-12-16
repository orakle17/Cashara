/**
 * Tip templates: pre-written tips with blanks ({like_this}) filled from findings.
 * DRAFT wording: the team approves templates once and the lawyer reads them.
 * Never promise a score, an approval or a loan (checked by tests).
 * Changing wording = a new version here; the same text is seeded into tip_templates.
 */
import type { FindingType } from "./rules";

export interface TipTemplate {
  findingType: FindingType;
  version: number;
  title: string;
  detail: string;
}

export const TIP_TEMPLATES: Record<FindingType, TipTemplate> = {
  account_unpaid: {
    findingType: "account_unpaid",
    version: 1,
    title: "Contact {lender} to agree a way to repay",
    detail:
      "Your {account_type} with {lender} hasn't been paid as agreed. Settled accounts look better than unpaid ones.",
  },
  record_mismatch: {
    findingType: "record_mismatch",
    version: 1,
    title: "Check the {account_type} with {lender}",
    detail:
      "The {fields} on it doesn't match yours. If it isn't yours, raise a dispute and we'll help you ask CRC to check it.",
  },
  late_payment_12m: {
    findingType: "late_payment_12m",
    version: 1,
    title: "Pay {lender} on time for the next {months_needed} months",
    detail:
      "Recent late payments affect your score the most. Your last late payment was in {last_late_month}.",
  },
  no_credit_history: {
    findingType: "no_credit_history",
    version: 1,
    title: "Start your credit record",
    detail:
      "Start a record with a small credit builder or a phone payment plan. Each on-time payment is added to your report.",
  },
  goal_needs_longer_record: {
    findingType: "goal_needs_longer_record",
    version: 1,
    title: "Build {months_needed} months of on-time payments",
    detail:
      "You need {months_needed} months of on-time payments for {goal}. You have {months_have}.",
  },
  many_searches_6m: {
    findingType: "many_searches_6m",
    version: 1,
    title: "Avoid applying to several lenders at once",
    detail:
      "You've had {count} lender searches in 6 months. Many searches close together can worry lenders.",
  },
};

/** Fills the blanks. Returns null if any blank can't be filled: such a tip is never shown. */
export function fill(
  text: string,
  values: Record<string, string | number | undefined>,
): string | null {
  let missing = false;
  const out = text.replace(/\{([a-z_]+)\}/g, (_, key: string) => {
    const value = values[key];
    if (value === undefined || value === null || String(value).trim() === "") {
      missing = true;
      return "";
    }
    return String(value);
  });
  return missing ? null : out;
}
