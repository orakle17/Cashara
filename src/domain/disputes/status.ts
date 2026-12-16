/**
 * Dispute steps, in plain words. The allowed moves are kept in step with
 * public.dispute_step_allowed in supabase/migrations (a test checks they match).
 */
import { formatDate } from "@/lib/format";

export type DisputeStatus =
  | "submitted"
  | "preparing_letter"
  | "sent_to_bureau"
  | "resolved_corrected"
  | "resolved_unchanged"
  | "withdrawn";

export const DISPUTE_STEPS: ReadonlyArray<readonly [DisputeStatus, DisputeStatus]> = [
  ["submitted", "preparing_letter"],
  ["submitted", "withdrawn"],
  ["preparing_letter", "sent_to_bureau"],
  ["preparing_letter", "withdrawn"],
  ["sent_to_bureau", "resolved_corrected"],
  ["sent_to_bureau", "resolved_unchanged"],
];

export const OPEN_STATUSES: DisputeStatus[] = ["submitted", "preparing_letter", "sent_to_bureau"];

export function isDisputeStatus(value: unknown): value is DisputeStatus {
  return (
    typeof value === "string" &&
    [...OPEN_STATUSES, "resolved_corrected", "resolved_unchanged", "withdrawn"].includes(value)
  );
}

export function isOpen(status: DisputeStatus): boolean {
  return OPEN_STATUSES.includes(status);
}

/** The person can withdraw until the dispute goes to CRC. */
export function canWithdraw(status: DisputeStatus): boolean {
  return DISPUTE_STEPS.some(([from, to]) => from === status && to === "withdrawn");
}

/** Steps the team can move a dispute to next (withdrawing is the person's choice only). */
export function teamNextSteps(status: DisputeStatus): DisputeStatus[] {
  return DISPUTE_STEPS.filter(([from, to]) => from === status && to !== "withdrawn").map(
    ([, to]) => to,
  );
}

/** What the person sees for each step. */
export const STATUS_TEXT: Record<DisputeStatus, { label: string; explain: string }> = {
  submitted: {
    label: "Received",
    explain: "We have your dispute. Next, we prepare a letter to CRC for you.",
  },
  preparing_letter: {
    label: "We're preparing your letter",
    explain: "We're writing to CRC about this record. You don't need to do anything.",
  },
  sent_to_bureau: {
    label: "Sent to CRC",
    explain:
      "CRC is checking the record with the lender. We'll tell you here as soon as they reply.",
  },
  resolved_corrected: {
    label: "CRC corrected your report",
    explain: "CRC agreed and changed the record. Your next report will show the change.",
  },
  resolved_unchanged: {
    label: "CRC didn't change it",
    explain:
      "CRC checked with the lender and kept the record as it is. If you still think it's wrong, contact the lender directly.",
  },
  withdrawn: {
    label: "You withdrew this dispute",
    explain: "Nothing was sent to CRC. You can start a new dispute at any time.",
  },
};

/** Short names for the team's screens. */
export const STATUS_ADMIN_LABEL: Record<DisputeStatus, string> = {
  submitted: "New",
  preparing_letter: "Preparing letter",
  sent_to_bureau: "Sent to CRC",
  resolved_corrected: "Closed: corrected",
  resolved_unchanged: "Closed: not changed",
  withdrawn: "Withdrawn by person",
};

export interface DisputeEvent {
  status: DisputeStatus;
  message: string | null;
  at: string;
}

export interface TimelineStep {
  label: string;
  /** "closed": the dispute ended without a correction (CRC kept it, or it was withdrawn). */
  state: "done" | "current" | "upcoming" | "closed";
  date: string | null;
  message: string | null;
}

const PATH: DisputeStatus[] = ["submitted", "preparing_letter", "sent_to_bureau"];

/**
 * The timeline on the person's dispute card: the usual path, with dates for the steps
 * reached, and the ending (a result or a withdrawal) once there is one.
 */
export function timeline(status: DisputeStatus, events: DisputeEvent[]): TimelineStep[] {
  const reached = new Map<DisputeStatus, DisputeEvent>();
  const messages = new Map<DisputeStatus, string[]>();
  for (const e of [...events].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    if (!reached.has(e.status)) reached.set(e.status, e);
    if (e.message) messages.set(e.status, [...(messages.get(e.status) ?? []), e.message]);
  }
  const ended = !isOpen(status);
  const steps: TimelineStep[] = PATH.filter(
    (s) => !(status === "withdrawn" && !reached.has(s)),
  ).map((s) => {
    const event = reached.get(s);
    const isCurrent = s === status;
    return {
      label: STATUS_TEXT[s].label,
      state: isCurrent ? "current" : event || ended ? "done" : "upcoming",
      date: event ? formatDate(event.at) : null,
      message: messages.get(s)?.join(" ") ?? null,
    };
  });
  if (ended) {
    const event = reached.get(status);
    steps.push({
      label: STATUS_TEXT[status].label,
      state: status === "resolved_corrected" ? "done" : "closed",
      date: event ? formatDate(event.at) : null,
      message: messages.get(status)?.join(" ") ?? null,
    });
  } else {
    steps.push({ label: "Result from CRC", state: "upcoming", date: null, message: null });
  }
  return steps;
}
