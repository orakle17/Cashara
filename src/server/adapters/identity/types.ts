export interface IdentityCheckRequest {
  /** Full 11-digit BVN. Used for this one call only and never stored or logged. */
  bvn: string;
  fullName: string;
  phoneE164: string;
}

export interface IdentityCheckResult {
  status: "verified" | "not_found" | "details_mismatch";
  nameMatch: boolean;
  phoneMatch: boolean;
  /** Only the last 4 digits ever come back from the adapter. */
  bvnLast4: string;
  checkedAt: string;
}

export interface IdentityAdapter {
  readonly provider: string;
  verifyBvn(request: IdentityCheckRequest): Promise<IdentityCheckResult>;
}
