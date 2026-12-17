/**
 * The promises every SMS, identity and bureau connection must keep, whoever provides it.
 * Each real provider runs these against its sandbox (with test numbers it supplies) before
 * its setting can be switched on; the mocks run them in every test run.
 */
import { expect } from "vitest";
import type { ConsentRecord } from "@/server/consent";
import { ConsentError } from "@/server/consent";
import type { BureauAdapter, BureauRequest } from "./bureau/types";
import type { IdentityAdapter, IdentityCheckRequest } from "./identity/types";
import type { SmsAdapter } from "./sms/types";

const consent = (
  type: ConsentRecord["type"],
  extra: Partial<ConsentRecord> = {},
): ConsentRecord => ({
  id: `contract-${type}`,
  type,
  wordingVersion: "contract-test",
  grantedAt: "2026-01-01T00:00:00Z",
  withdrawnAt: null,
  ...extra,
});

export async function smsContract(sms: SmsAdapter, testNumber: string) {
  expect(sms.provider).toBeTruthy();
  const sent = await sms.send({ to: testNumber, body: "Cashara contract test." });
  expect(typeof sent.messageId).toBe("string");
  expect(sent.messageId.length).toBeGreaterThan(0);
  // Never accepts a number that isn't +234.
  await expect(sms.send({ to: "+447700900000", body: "x" })).rejects.toThrow();
}

export async function identityContract(
  identity: IdentityAdapter,
  cases: { verified: IdentityCheckRequest; notFound: IdentityCheckRequest },
) {
  expect(identity.supports.length).toBeGreaterThan(0);
  const ok = await identity.verify(cases.verified);
  expect(ok.status).toBe("verified");
  // Only the last 4 digits come back, never the full number.
  expect(ok.idLast4).toMatch(/^\d{4}$/);
  expect(JSON.stringify(ok)).not.toContain(cases.verified.idNumber);
  expect(Number.isNaN(Date.parse(ok.checkedAt))).toBe(false);
  const missing = await identity.verify(cases.notFound);
  expect(missing.status).toBe("not_found");
}

export async function bureauContract(
  bureau: BureauAdapter,
  subjects: { withFile: BureauRequest["subject"]; noFile: BureauRequest["subject"] },
) {
  // No pull without a current report-pull consent.
  await expect(
    bureau.pullReport({ subject: subjects.withFile, consent: consent("marketing") }),
  ).rejects.toBeInstanceOf(ConsentError);
  await expect(
    bureau.pullReport({
      subject: subjects.withFile,
      consent: consent("credit_report_pull", { withdrawnAt: "2026-02-01T00:00:00Z" }),
    }),
  ).rejects.toBeInstanceOf(ConsentError);

  const pull = consent("credit_report_pull");
  const found = await bureau.pullReport({ subject: subjects.withFile, consent: pull });
  expect(found.status).toBe("found");
  if (found.status === "found") {
    const r = found.report;
    expect(r.consentId).toBe(pull.id);
    expect(r.score).toBeGreaterThanOrEqual(300);
    expect(r.score).toBeLessThanOrEqual(850);
    for (const a of r.accounts) {
      expect(a.monthlyHistory).toHaveLength(12);
      expect(a.balance).toBeGreaterThanOrEqual(0);
    }
    expect(r.scoreHistory.at(-1)?.score).toBe(r.score);
  }
  // The most common case: no credit file. It's a result, not an error.
  const none = await bureau.pullReport({ subject: subjects.noFile, consent: pull });
  expect(none.status).toBe("no_file");

  // Disputes go only with a current dispute consent, and come back with a reference.
  await expect(bureau.submitDispute({ consent: pull, letter: "Letter" })).rejects.toBeInstanceOf(
    ConsentError,
  );
  const receipt = await bureau.submitDispute({
    consent: consent("dispute_to_crc"),
    letter: "Letter",
  });
  expect(receipt.reference.length).toBeGreaterThan(0);
}
