import { assertConsent } from "@/server/consent";
import type { PreapprovalAdapter, PreapprovalRequest, PreapprovalResult } from "./types";

/**
 * Lender check mock (EXAMPLE ONLY): "likely" with no late payments and 6+ months on time,
 * "unlikely" otherwise, and "couldn't check" for phone numbers ending in 7, so every answer
 * can be seen on a test build. It checks the consent names the lender first.
 */
export class MockPreapprovalAdapter implements PreapprovalAdapter {
  readonly provider = "mock";
  constructor(private readonly now: () => Date = () => new Date()) {}

  async check({
    consent,
    partnerId,
    applicant,
    summary,
  }: PreapprovalRequest): Promise<PreapprovalResult> {
    assertConsent(consent, "preapproval_check", { now: this.now(), partnerId });
    const checkedAt = this.now().toISOString();
    if (applicant.phoneE164.endsWith("7")) return { outcome: "not_available", checkedAt };
    const likely = summary.late12m === 0 && summary.onTimeMonths >= 6;
    return { outcome: likely ? "likely" : "unlikely", checkedAt };
  }
}
