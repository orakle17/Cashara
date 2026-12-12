import type { CreditReport } from "@/domain/credit";
import type { ConsentRecord } from "@/server/consent";

export interface BureauRequest {
  /**
   * Who to look up. For a real bureau this is a reference resolved on the server from the
   * verified identity check (never a raw BVN passed around the app).
   */
  subjectRef: string;
  /** The user's current consent to pull their report. Required for every pull. */
  consent: ConsentRecord;
}

export type BureauResult =
  | { status: "found"; report: CreditReport }
  /** The bureau has no credit file for this person: Cashara's most common user. */
  | { status: "no_file"; checkedAt: string; consentId: string };

export interface BureauAdapter {
  readonly provider: string;
  pullReport(request: BureauRequest): Promise<BureauResult>;
}
