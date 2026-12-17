/**
 * A lender's own check (pre-approval). Its answer is a likelihood from the lender, never an
 * approval, and is used for 30 days. Everything sent is listed before the person agrees.
 */
export type CheckOutcome = "likely" | "unlikely" | "not_available";

export const CHECK_DAYS = 30;

export function isFresh(checkedAt: string, now: Date = new Date()): boolean {
  return now.getTime() - Date.parse(checkedAt) < CHECK_DAYS * 24 * 60 * 60 * 1000;
}

export function checkLabel(
  outcome: CheckOutcome,
  partner: string,
): { label: string; explain: string } {
  switch (outcome) {
    case "likely":
      return {
        label: `${partner}'s check: likely to accept you`,
        explain: `This came from ${partner}. They still make the final decision when you apply.`,
      };
    case "unlikely":
      return {
        label: `${partner}'s check: unlikely right now`,
        explain: "Your tips show what to work on. You can check again in 30 days.",
      };
    case "not_available":
      return {
        label: `${partner} couldn't check right now`,
        explain: "We're showing our own estimate instead. Try again later.",
      };
  }
}

export type ShowsOnReport = "no" | "yes" | "unknown";

export function showsOnReportText(value: ShowsOnReport, partner: string): string {
  if (value === "no") return `${partner} says this check doesn't show on your credit report.`;
  if (value === "yes") return `${partner} says this check shows on your credit report as a search.`;
  return `We don't know yet whether ${partner}'s check shows on your credit report.`;
}

/** What's sent to the lender for its check, in plain words, for the consent screen. */
export function checkSends(needsId: boolean, idName: string): string[] {
  return [
    "Your name and phone number",
    "A summary of your credit report: your score, months of on-time payments and late payments",
    "The amount and term you're looking at",
    ...(needsId
      ? [`Your ${idName}, which you type in for this check only. Cashara doesn't keep it.`]
      : []),
  ];
}
