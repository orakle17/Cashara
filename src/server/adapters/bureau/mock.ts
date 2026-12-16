import { assertConsent } from "@/server/consent";
import { isSampleSubject, sampleReport, type SampleSubjectRef } from "./sample-data";
import type {
  BureauAdapter,
  BureauRequest,
  BureauResult,
  DisputeReceipt,
  DisputeRequest,
} from "./types";

/**
 * Which EXAMPLE file a signed-up person gets from the mock, by the last digit of the
 * identity number they type. Shown on the sign-up screen while the bureau is a mock.
 */
export const MOCK_PERSON_FILES: Record<string, SampleSubjectRef> = {
  "1": "sample-mixed",
  "2": "sample-thin",
};

/**
 * Bureau mock: returns the EXAMPLE credit files in sample-data.ts. Anyone else gets
 * "no file", like most new users. It still checks consent on every pull.
 */
export class MockBureauAdapter implements BureauAdapter {
  readonly provider = "mock";

  constructor(private readonly now: () => Date = () => new Date()) {}

  async pullReport({ subject, consent }: BureauRequest): Promise<BureauResult> {
    assertConsent(consent, "credit_report_pull", { now: this.now() });
    let ref: string | undefined;
    if ("sampleRef" in subject) ref = subject.sampleRef;
    else ref = MOCK_PERSON_FILES[subject.person.idNumber.slice(-1)];

    const report = ref && isSampleSubject(ref) ? sampleReport(ref, consent.id) : null;
    if (!report) {
      return { status: "no_file", checkedAt: this.now().toISOString(), consentId: consent.id };
    }
    // A real pull happens now; keep the sample history but date this pull today.
    if ("person" in subject) {
      const pulledAt = this.now().toISOString();
      report.pulledAt = pulledAt;
      const last = report.scoreHistory.at(-1);
      if (last) last.recordedAt = pulledAt;
    }
    return { status: "found", report };
  }

  /** Checks the consent and returns a made-up reference, marked as an example. */
  async submitDispute({ consent, letter }: DisputeRequest): Promise<DisputeReceipt> {
    assertConsent(consent, "dispute_to_crc", { now: this.now() });
    if (!letter.trim()) throw new Error("A dispute needs its letter");
    const digits = String(this.now().getTime()).slice(-6);
    return { reference: `EXAMPLE-CRC-${digits}`, isExample: true };
  }
}
