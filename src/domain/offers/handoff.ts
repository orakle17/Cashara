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
): { label: string; explain: string } {
  switch (status) {
    case "sent":
      return {
        label: "You went to the lender",
        explain: `You went to ${partner}'s website to apply. We'll show what ${partner} tells us here.`,
      };
    case "approved":
      return {
        label: `${partner} accepted your application`,
        explain: `${partner} made this decision. Check the final terms with them before you agree.`,
      };
    case "declined":
      return {
        label: `${partner} didn't accept this application`,
        explain: "Your tips show steps that can improve your chances next time.",
      };
    case "funded":
      return {
        label: `${partner} says it paid out`,
        explain: `Pay on time each month: it builds your credit record.`,
      };
    case "withdrawn":
      return {
        label: "You withdrew your consent",
        explain: `We've stopped using the reference with ${partner}.`,
      };
  }
}

/** The partner's apply page with Cashara's reference in it. */
export function applyLink(template: string, reference: string): string {
  if (!/^(https:\/\/|\/offers\/example-lender)/.test(template))
    throw new Error("Apply links must use https");
  return template.includes("{ref}")
    ? template.replaceAll("{ref}", encodeURIComponent(reference))
    : `${template}${template.includes("?") ? "&" : "?"}ref=${encodeURIComponent(reference)}`;
}
