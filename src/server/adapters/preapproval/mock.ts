import type { PreapprovalAdapter, PreapprovalResult } from "./types";

/** Pre-approval mock: the mixed and thin sample users get "likely"; everyone else "not available". */
export class MockPreapprovalAdapter implements PreapprovalAdapter {
  readonly provider = "mock";
  constructor(private readonly now: () => Date = () => new Date()) {}

  async check({
    subjectRef,
    consentId,
  }: {
    productId: string;
    subjectRef: string;
    consentId: string;
  }): Promise<PreapprovalResult> {
    if (!consentId) throw new Error("A pre-approval check needs the user's consent.");
    const outcome =
      subjectRef === "sample-mixed" || subjectRef === "sample-thin" ? "likely" : "not_available";
    return { outcome, checkedAt: this.now().toISOString() };
  }
}
