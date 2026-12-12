import { assertConsent } from "@/server/consent";
import { isSampleSubject, sampleReport } from "./sample-data";
import type { BureauAdapter, BureauRequest, BureauResult } from "./types";

/**
 * Bureau mock: returns the EXAMPLE credit files in sample-data.ts. Anyone it doesn't
 * recognise gets "no file", like most new users. It still checks consent on every pull.
 */
export class MockBureauAdapter implements BureauAdapter {
  readonly provider = "mock";

  constructor(private readonly now: () => Date = () => new Date()) {}

  async pullReport({ subjectRef, consent }: BureauRequest): Promise<BureauResult> {
    assertConsent(consent, "credit_report_pull", { now: this.now() });
    const report = isSampleSubject(subjectRef) ? sampleReport(subjectRef, consent.id) : null;
    if (!report) {
      return { status: "no_file", checkedAt: this.now().toISOString(), consentId: consent.id };
    }
    return { status: "found", report };
  }
}
