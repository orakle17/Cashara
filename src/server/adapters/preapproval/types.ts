import type { ConsentRecord } from "@/server/consent";

export interface PreapprovalRequest {
  /** The person's consent naming this lender (type preapproval_check). */
  consent: ConsentRecord & { partnerId?: string };
  partnerId: string;
  productId: string;
  /** Exactly what the consent screen listed: nothing else is sent. */
  applicant: { fullName: string; phoneE164: string; idNumber?: string };
  summary: { score: number | null; onTimeMonths: number; late12m: number };
  amount: number;
  termMonths: number | null;
}

export interface PreapprovalResult {
  /** The lender's own estimate. Never shown as an approval: the lender still decides. */
  outcome: "likely" | "unlikely" | "not_available";
  checkedAt: string;
}

export interface PreapprovalAdapter {
  readonly provider: string;
  check(request: PreapprovalRequest): Promise<PreapprovalResult>;
}
