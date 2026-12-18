import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";

/** What a person can say is wrong with a record. Values match disputes.reason in the database. */

export type DisputeReason =
  "not_mine" | "wrong_balance" | "wrong_payment_status" | "wrong_details" | "other";

export type RecordKind = "account" | "search";

/** The reasons for each kind of record, in the chosen language (English by default). */
export function reasonsFor(
  m: Messages["disputes"] = en.disputes,
): Record<RecordKind, Array<{ value: DisputeReason; label: string }>> {
  return {
    account: (Object.entries(m.reasons.account) as Array<[DisputeReason, string]>).map(
      ([value, label]) => ({ value, label }),
    ),
    search: (Object.entries(m.reasons.search) as Array<[DisputeReason, string]>).map(
      ([value, label]) => ({ value, label }),
    ),
  };
}

export const REASONS = reasonsFor();

export function isReasonFor(kind: RecordKind, value: unknown): value is DisputeReason {
  return REASONS[kind].some((r) => r.value === value);
}

export function reasonLabel(
  kind: RecordKind,
  reason: DisputeReason,
  m: Messages["disputes"] = en.disputes,
): string {
  const words: Partial<Record<DisputeReason, string>> = m.reasons[kind];
  return words[reason] ?? m.reasons.account.other;
}

export const NOTE_MAX = 1000;

/**
 * Notes go to CRC, so they must not carry an identity number, card number or PIN.
 * Returns a plain message if the note looks like it has one.
 */
export function noteProblem(
  note: string,
  idName: string,
  m: Messages["disputes"] = en.disputes,
): string | null {
  if (note.length > NOTE_MAX) return say(m.noteTooLong, { max: NOTE_MAX });
  if (/\d[\d\s-]{9,}\d/.test(note)) return say(m.noteNumbers, { id: idName });
  return null;
}
