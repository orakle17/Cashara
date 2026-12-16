/** What a person can say is wrong with a record. Values match disputes.reason in the database. */

export type DisputeReason =
  "not_mine" | "wrong_balance" | "wrong_payment_status" | "wrong_details" | "other";

export type RecordKind = "account" | "search";

export const REASONS: Record<RecordKind, Array<{ value: DisputeReason; label: string }>> = {
  account: [
    { value: "not_mine", label: "This account isn't mine" },
    { value: "wrong_balance", label: "The balance is wrong" },
    { value: "wrong_payment_status", label: "The payment history is wrong" },
    { value: "wrong_details", label: "Other details are wrong" },
    { value: "other", label: "Something else" },
  ],
  search: [
    { value: "not_mine", label: "I didn't apply for this" },
    { value: "other", label: "Something else" },
  ],
};

export function isReasonFor(kind: RecordKind, value: unknown): value is DisputeReason {
  return REASONS[kind].some((r) => r.value === value);
}

export function reasonLabel(kind: RecordKind, reason: DisputeReason): string {
  return REASONS[kind].find((r) => r.value === reason)?.label ?? "Something else";
}

export const NOTE_MAX = 1000;

/**
 * Notes go to CRC, so they must not carry an identity number, card number or PIN.
 * Returns a plain message if the note looks like it has one.
 */
export function noteProblem(note: string, idName: string): string | null {
  if (note.length > NOTE_MAX) return `Keep your note under ${NOTE_MAX} characters.`;
  if (/\d[\d\s-]{9,}\d/.test(note)) {
    return `Please take out long numbers, like your ${idName} or a card number. CRC doesn't need them in your note.`;
  }
  return null;
}
