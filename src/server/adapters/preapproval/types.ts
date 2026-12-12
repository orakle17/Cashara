export interface PreapprovalResult {
  /** The lender's own estimate. Never shown as an approval: the lender still decides. */
  outcome: "likely" | "unlikely" | "not_available";
  checkedAt: string;
}

export interface PreapprovalAdapter {
  readonly provider: string;
  check(request: {
    productId: string;
    subjectRef: string;
    consentId: string;
  }): Promise<PreapprovalResult>;
}
