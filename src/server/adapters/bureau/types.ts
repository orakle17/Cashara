import type { CreditReport } from "@/domain/credit";
import type { IdentityNumberType } from "@/lib/identity-number";
import type { ConsentRecord } from "@/server/consent";

/** The person to look up, held in memory for this one call and never logged. */
export interface BureauPerson {
  idType: IdentityNumberType;
  idNumber: string;
  fullName: string;
  phoneE164: string;
}

export interface BureauRequest {
  /** A real person (after sign-up), or a sample reference for the example pages. */
  subject: { person: BureauPerson } | { sampleRef: string };
  /** The person's current consent to pull their report. Required for every pull. */
  consent: ConsentRecord;
}

export type BureauResult =
  | { status: "found"; report: CreditReport }
  /** The bureau has no credit file for this person: Cashara's most common user. */
  | { status: "no_file"; checkedAt: string; consentId: string };

/** A dispute about one record, sent with the person's consent (type dispute_to_crc). */
export interface DisputeRequest {
  consent: ConsentRecord;
  /** The letter the team prepared, with the person's name and last 4 identity digits. */
  letter: string;
}

export interface DisputeReceipt {
  /** The bureau's reference for this dispute. */
  reference: string;
  /** True when the reference is made up by the mock. */
  isExample: boolean;
}

export interface BureauAdapter {
  readonly provider: string;
  pullReport(request: BureauRequest): Promise<BureauResult>;
  submitDispute(request: DisputeRequest): Promise<DisputeReceipt>;
}
