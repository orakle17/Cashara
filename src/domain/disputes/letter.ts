/**
 * The letter the team sends CRC for a dispute. DRAFT: the lawyer must approve the template.
 * Like tips, a letter is never produced with a blank left unfilled.
 */
import { identityNumberInfo, type IdentityNumberType } from "@/lib/identity-number";
import { reasonLabel, type DisputeReason, type RecordKind } from "./reasons";

export const LETTER_TEMPLATE_VERSION = "dispute-letter-v0-draft";

const LETTER = `{date}

To: CRC Credit Bureau Limited, Disputes

Dispute about a record on the credit report of {full_name}

{company} runs Cashara and writes on behalf of {full_name}, who asked us to raise this dispute and agreed that we may share these details with you on {consent_date}. Their {id_name} ends in {id_last4}.

The record: {record}
What they say is wrong: {reason}
{note_line}
Please check this record with the lender and correct it if it is wrong. Please reply to us with your reference number and the result.

{company}, for Cashara`;

export interface LetterInput {
  date: string;
  company: string;
  fullName: string | null;
  idType: IdentityNumberType | null;
  idLast4: string | null;
  consentDate: string;
  kind: RecordKind;
  record: string;
  reason: DisputeReason;
  note: string | null;
}

/** The letter, or null if anything it needs is missing (the team then sees what to fix). */
export function disputeLetter(input: LetterInput): string | null {
  if (!input.fullName?.trim() || !input.idType || !input.idLast4 || !input.record.trim()) {
    return null;
  }
  const values: Record<string, string> = {
    date: input.date,
    company: input.company,
    full_name: input.fullName.trim(),
    consent_date: input.consentDate,
    id_name: identityNumberInfo(input.idType).short,
    id_last4: input.idLast4,
    record: input.record,
    reason: reasonLabel(input.kind, input.reason),
    note_line: input.note?.trim() ? `In their words: "${input.note.trim()}"\n` : "",
  };
  let missing = false;
  const text = LETTER.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = values[key];
    if (value === undefined) missing = true;
    return value ?? "";
  });
  return missing ? null : text;
}
