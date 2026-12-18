import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";

/**
 * Going to a partner's website to apply. Cashara passes only a reference number; the partner
 * reports back what happened. Statuses match public.referral_step_allowed (a test checks).
 */
export type HandoffStatus = "sent" | "approved" | "declined" | "funded" | "withdrawn";

export const HANDOFF_STEPS: ReadonlyArray<readonly [HandoffStatus, HandoffStatus]> = [
  ["sent", "approved"],
  ["sent", "declined"],
  ["sent", "withdrawn"],
  ["approved", "funded"],
  ["approved", "declined"],
];

export function isHandoffStatus(value: unknown): value is HandoffStatus {
  return (
    typeof value === "string" &&
    ["sent", "approved", "declined", "funded", "withdrawn"].includes(value)
  );
}

/** Steps the team can record (withdrawing is the person's choice). */
export function teamHandoffSteps(status: HandoffStatus): HandoffStatus[] {
  return HANDOFF_STEPS.filter(([from, to]) => from === status && to !== "withdrawn").map(
    ([, to]) => to,
  );
}

/** What the person sees. Every outcome is the lender's, and says so. */
export function handoffText(
  status: HandoffStatus,
  partner: string,
  m: Messages["offerWords"]["handoff"] = en.offerWords.handoff,
): { label: string; explain: string } {
  const v = { partner };
  return { label: say(m[status], v), explain: say(m[`${status}Explain`], v) };
}

/** The partner's apply page with Cashara's reference in it. */
export function applyLink(template: string, reference: string): string {
  if (!/^(https:\/\/|\/offers\/example-lender)/.test(template))
    throw new Error("Apply links must use https");
  return template.includes("{ref}")
    ? template.replaceAll("{ref}", encodeURIComponent(reference))
    : `${template}${template.includes("?") ? "&" : "?"}ref=${encodeURIComponent(reference)}`;
}
