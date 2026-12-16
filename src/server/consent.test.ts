import { describe, expect, it } from "vitest";
import { assertConsent, ConsentError, type ConsentRecord } from "./consent";

const now = new Date("2026-12-12T10:00:00Z");
const pull: ConsentRecord = {
  id: "c1",
  type: "credit_report_pull",
  wordingVersion: "report-pull-v0-placeholder",
  grantedAt: "2026-12-01T09:00:00Z",
  withdrawnAt: null,
};

function reasonOf(fn: () => void): string | undefined {
  try {
    fn();
  } catch (error) {
    if (error instanceof ConsentError) return error.reason;
    throw error;
  }
  return undefined;
}

describe("assertConsent", () => {
  it("accepts a current consent of the right type", () => {
    expect(() => assertConsent(pull, "credit_report_pull", { now })).not.toThrow();
  });
  it("refuses when there is no consent", () => {
    expect(reasonOf(() => assertConsent(null, "credit_report_pull", { now }))).toBe("missing");
    expect(reasonOf(() => assertConsent({ ...pull, id: "" }, "credit_report_pull", { now }))).toBe(
      "missing",
    );
  });
  it("refuses a consent given for something else", () => {
    expect(
      reasonOf(() => assertConsent({ ...pull, type: "marketing" }, "credit_report_pull", { now })),
    ).toBe("wrong_type");
  });
  it("refuses a withdrawn consent", () => {
    const withdrawn = { ...pull, withdrawnAt: "2026-12-10T09:00:00Z" };
    expect(reasonOf(() => assertConsent(withdrawn, "credit_report_pull", { now }))).toBe(
      "withdrawn",
    );
  });
  it("still accepts a consent whose withdrawal is in the future", () => {
    const later = { ...pull, withdrawnAt: "2026-12-20T09:00:00Z" };
    expect(() => assertConsent(later, "credit_report_pull", { now })).not.toThrow();
  });
  it("refuses a consent dated in the future", () => {
    expect(
      reasonOf(() =>
        assertConsent({ ...pull, grantedAt: "2026-12-13T00:00:00Z" }, "credit_report_pull", {
          now,
        }),
      ),
    ).toBe("not_yet_valid");
  });
  it("requires a referral consent to name the same partner", () => {
    const referral: ConsentRecord = { ...pull, type: "partner_referral", partnerId: "p1" };
    expect(() =>
      assertConsent(referral, "partner_referral", { now, partnerId: "p1" }),
    ).not.toThrow();
    expect(
      reasonOf(() => assertConsent(referral, "partner_referral", { now, partnerId: "p2" })),
    ).toBe("wrong_partner");
  });
  it("uses plain-language messages", () => {
    try {
      assertConsent(null, "credit_report_pull", { now });
    } catch (error) {
      expect((error as Error).message).toBe("We need your permission before we can do this.");
    }
  });
});

describe("assertConsent: disputes", () => {
  const dispute: ConsentRecord = { ...pull, id: "d1", type: "dispute_to_crc" };
  it("accepts a current dispute consent and refuses a report consent in its place", () => {
    expect(() => assertConsent(dispute, "dispute_to_crc", { now })).not.toThrow();
    expect(reasonOf(() => assertConsent(pull, "dispute_to_crc", { now }))).toBe("wrong_type");
  });
});
