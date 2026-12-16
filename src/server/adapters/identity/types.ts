import type { IdentityNumberType } from "@/lib/identity-number";

export interface IdentityCheckRequest {
  /** BVN or NIN, as set by CASHARA_IDENTITY_NUMBER. */
  idType: IdentityNumberType;
  /** The full number. Used for this one call only and never stored or logged. */
  idNumber: string;
  fullName: string;
  phoneE164: string;
}

export interface IdentityCheckResult {
  idType: IdentityNumberType;
  status: "verified" | "not_found" | "details_mismatch";
  nameMatch: boolean;
  phoneMatch: boolean;
  /** Only the last 4 digits ever come back from the adapter. */
  idLast4: string;
  checkedAt: string;
}

export interface IdentityAdapter {
  readonly provider: string;
  /** Which identity numbers this provider can check. */
  readonly supports: readonly IdentityNumberType[];
  verify(request: IdentityCheckRequest): Promise<IdentityCheckResult>;
}
