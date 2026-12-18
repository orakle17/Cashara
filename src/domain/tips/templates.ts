/**
 * Tip templates: pre-written tips with blanks ({like_this}) filled from findings.
 * DRAFT wording: the team approves templates once and the lawyer reads them.
 * Never promise a score, an approval or a loan (checked by tests).
 * Changing wording = a new version here; the same text is seeded into tip_templates.
 */
import type { Locale } from "@/i18n";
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

/**
 * The same tips in Pidgin (Naijá). DRAFT, like the rest of the Pidgin: a fluent reader checks
 * them before Pidgin is switched on. Same blanks as the English (checked by tests).
 */
export const TIP_TEMPLATES_PCM: Record<FindingType, TipTemplate> = {
  account_unpaid: {
    findingType: "account_unpaid",
    version: 1,
    title: "Talk to {lender} make una agree how you go pay back",
    detail:
      "You never pay your {account_type} with {lender} as una agree. Account wey you don settle dey look better pass the one wey you never pay.",
  },
  record_mismatch: {
    findingType: "record_mismatch",
    version: 1,
    title: "Check the {account_type} with {lender}",
    detail:
      "The {fields} for am no match your own. If e no be your own, raise dispute and we go help you ask CRC make dem check am.",
  },
  late_payment_12m: {
    findingType: "late_payment_12m",
    version: 1,
    title: "Pay {lender} on time for the next {months_needed} months",
    detail:
      "Payment wey late recently dey affect your score pass. Your last late payment na for {last_late_month}.",
  },
  no_credit_history: {
    findingType: "no_credit_history",
    version: 1,
    title: "Start your credit record",
    detail:
      "Start record with small credit builder or phone payment plan. Every payment wey you make on time go enter your report.",
  },
  goal_needs_longer_record: {
    findingType: "goal_needs_longer_record",
    version: 1,
    title: "Build {months_needed} months of on-time payments",
    detail:
      "You need {months_needed} months of on-time payments for {goal}. You get {months_have}.",
  },
  many_searches_6m: {
    findingType: "many_searches_6m",
    version: 1,
    title: "No apply to plenty lenders at the same time",
    detail:
      "You don get {count} lender searches for 6 months. If plenty searches dey close together, lenders fit worry.",
  },
};

/** The tips in a language. */
export function templatesFor(locale: Locale): Record<FindingType, TipTemplate> {
  return locale === "pcm" ? TIP_TEMPLATES_PCM : TIP_TEMPLATES;
}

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
