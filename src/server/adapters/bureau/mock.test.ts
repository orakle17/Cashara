import { describe, expect, it } from "vitest";
import { bandForScore, reportSummary, scoreChange, SCORE_MAX, SCORE_MIN } from "@/domain/credit";
import { ConsentError, type ConsentRecord } from "@/server/consent";
import { MockBureauAdapter } from "./mock";
import { SAMPLE_FILES, type SampleSubjectRef } from "./sample-data";

const now = new Date("2026-12-12T10:00:00Z");
const consent: ConsentRecord = {
  id: "consent-test",
  type: "credit_report_pull",
  wordingVersion: "report-pull-v0-placeholder",
  grantedAt: "2026-12-01T07:00:00Z",
  withdrawnAt: null,
};
const bureau = new MockBureauAdapter(() => now);

async function found(ref: SampleSubjectRef) {
  const result = await bureau.pullReport({ subject: { sampleRef: ref }, consent });
  if (result.status !== "found") throw new Error(`${ref} should have a file`);
  return result.report;
}

describe("bureau mock: consent", () => {
  it("refuses to pull without consent", async () => {
    await expect(
      bureau.pullReport({
        subject: { sampleRef: "sample-mixed" },
        consent: undefined as unknown as ConsentRecord,
      }),
    ).rejects.toBeInstanceOf(ConsentError);
  });
  it("refuses to pull after consent is withdrawn", async () => {
    await expect(
      bureau.pullReport({
        subject: { sampleRef: "sample-mixed" },
        consent: { ...consent, withdrawnAt: "2026-12-05T00:00:00Z" },
      }),
    ).rejects.toMatchObject({ reason: "withdrawn" });
  });
  it("links every report to the consent that allowed it", async () => {
    expect((await found("sample-mixed")).consentId).toBe("consent-test");
  });
});

describe("bureau mock: the three sample users", () => {
  it("has a mixed record like Amaka: one late payment and one record that doesn't match", async () => {
    const report = await found("sample-mixed");
    const summary = reportSummary(report);
    expect(report.score).toBe(612);
    expect(report.scoreBand).toBe("fair");
    expect(scoreChange(report)).toBe(18);
    expect(summary.latePayments).toBe(1);
    expect(summary.recordsToCheck).toBe(1);
    expect(summary.searchesLastSixMonths).toBe(2);
  });
  it("has a thin file with exactly one account", async () => {
    const report = await found("sample-thin");
    expect(report.accounts).toHaveLength(1);
    expect(reportSummary(report).latePayments).toBe(0);
  });
  it("returns no file for the no-file user", async () => {
    const result = await bureau.pullReport({ subject: { sampleRef: "sample-no-file" }, consent });
    expect(result).toEqual({
      status: "no_file",
      checkedAt: now.toISOString(),
      consentId: "consent-test",
    });
  });
  it("returns no file for anyone it doesn't know", async () => {
    const result = await bureau.pullReport({ subject: { sampleRef: "someone-new" }, consent });
    expect(result.status).toBe("no_file");
  });
  it("returns a fresh copy each time, so callers can't change the sample data", async () => {
    const first = await found("sample-mixed");
    first.accounts[0]!.balance = 1;
    expect((await found("sample-mixed")).accounts[0]!.balance).toBe(42000);
  });
});

describe("bureau mock: signed-up people", () => {
  const person = (idNumber: string) => ({
    idType: "bvn" as const,
    idNumber,
    fullName: "Example Person",
    phoneE164: "+2348031234567",
  });
  it("picks the example file from the last digit of the number", async () => {
    const mixed = await bureau.pullReport({ subject: { person: person("22123456781") }, consent });
    const thin = await bureau.pullReport({ subject: { person: person("22123456782") }, consent });
    const none = await bureau.pullReport({ subject: { person: person("22123456789") }, consent });
    expect(mixed.status === "found" && mixed.report.score).toBe(612);
    expect(thin.status === "found" && thin.report.accounts.length).toBe(1);
    expect(none.status).toBe("no_file");
  });
  it("dates the pull today, keeping the history in order", async () => {
    const result = await bureau.pullReport({ subject: { person: person("22123456781") }, consent });
    if (result.status !== "found") throw new Error("expected a file");
    expect(result.report.pulledAt).toBe(now.toISOString());
    expect(result.report.scoreHistory.at(-1)?.recordedAt).toBe(now.toISOString());
  });
});

describe("bureau mock: sample data is realistic and consistent", () => {
  const refs = (Object.keys(SAMPLE_FILES) as SampleSubjectRef[]).filter((r) => SAMPLE_FILES[r]);

  it.each(refs)("%s: score is on the 300–850 scale and matches its band", async (ref) => {
    const report = await found(ref);
    expect(report.score).toBeGreaterThanOrEqual(SCORE_MIN);
    expect(report.score).toBeLessThanOrEqual(SCORE_MAX);
    expect(report.scoreBand).toBe(bandForScore(report.score));
  });

  it.each(refs)("%s: score history is in date order and ends with this report", async (ref) => {
    const report = await found(ref);
    const times = report.scoreHistory.map((p) => Date.parse(p.recordedAt));
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    expect(report.scoreHistory.at(-1)).toEqual({
      score: report.score,
      recordedAt: report.pulledAt,
    });
  });

  it.each(refs)("%s: every account adds up", async (ref) => {
    const report = await found(ref);
    for (const account of report.accounts) {
      expect(account.monthlyHistory).toHaveLength(12);
      expect(account.balance).toBeGreaterThanOrEqual(0);
      expect(account.balance).toBeLessThanOrEqual(account.originalAmount);
      // The 12-month strip can't show more payments than the totals say happened.
      const onTime = account.monthlyHistory.filter((m) => m === "on_time").length;
      const late = account.monthlyHistory.filter((m) => m === "late").length;
      expect(onTime).toBeLessThanOrEqual(account.paymentsOnTime);
      expect(late).toBeLessThanOrEqual(account.paymentsLate);
      expect(account.lastLateDate === null).toBe(account.paymentsLate === 0);
      if (account.status === "closed") {
        expect(account.closedOn).not.toBeNull();
        expect(account.balance).toBe(0);
      } else {
        expect(account.closedOn).toBeNull();
      }
      expect(Date.parse(account.openedOn)).toBeLessThan(Date.parse(report.pulledAt));
    }
  });

  it.each(refs)("%s: every lender is marked as an example", async (ref) => {
    const report = await found(ref);
    const names = [
      ...report.accounts.map((a) => a.lenderName),
      ...report.enquiries.map((e) => e.lenderName),
    ];
    for (const name of names) expect(name).toMatch(/\(example\)$/);
  });
});

describe("bureau mock: disputes", () => {
  const disputeConsent: ConsentRecord = { ...consent, id: "d1", type: "dispute_to_crc" };
  it("returns an example reference for a dispute with its consent", async () => {
    const receipt = await bureau.submitDispute({ consent: disputeConsent, letter: "Letter" });
    expect(receipt.isExample).toBe(true);
    expect(receipt.reference).toMatch(/^EXAMPLE-CRC-\d{6}$/);
  });
  it("refuses a dispute without the dispute consent", async () => {
    await expect(bureau.submitDispute({ consent, letter: "Letter" })).rejects.toBeInstanceOf(
      ConsentError,
    );
    await expect(
      bureau.submitDispute({
        consent: { ...disputeConsent, withdrawnAt: "2026-12-10T00:00:00Z" },
        letter: "Letter",
      }),
    ).rejects.toBeInstanceOf(ConsentError);
  });
  it("refuses a dispute without a letter", async () => {
    await expect(bureau.submitDispute({ consent: disputeConsent, letter: " " })).rejects.toThrow();
  });
});
