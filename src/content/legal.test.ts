import { describe, expect, it } from "vitest";
import {
  CURRENT_REPORT_PULL_CONSENT,
  privacyNotice,
  REPORT_PULL_CONSENTS,
  reportPullConsentText,
} from "./legal";

describe("report-pull consent wording", () => {
  it("names the identity number in use", () => {
    expect(reportPullConsentText("bvn")).toContain("use my BVN to ask CRC Credit Bureau");
    expect(reportPullConsentText("nin")).toContain("use my NIN to ask CRC Credit Bureau");
  });
  it("is still marked as a draft version", () => {
    expect(CURRENT_REPORT_PULL_CONSENT).toMatch(/draft/);
  });
  it("says how to withdraw and doesn't promise a loan or score", () => {
    const text = reportPullConsentText("bvn");
    expect(text).toMatch(/withdraw this at any time/);
    expect(text).not.toMatch(/approv|guarantee|loan/i);
  });
  it("gives the same text for the same version every time (what's shown is what's stored)", () => {
    expect(reportPullConsentText("bvn", CURRENT_REPORT_PULL_CONSENT)).toBe(
      reportPullConsentText("bvn"),
    );
  });
  it("refuses an unknown version", () => {
    expect(() => reportPullConsentText("bvn", "made-up")).toThrow();
  });
  it("keeps every version", () => {
    expect(Object.keys(REPORT_PULL_CONSENTS)).toContain("report-pull-v0-draft");
  });
});

describe("privacy notice", () => {
  it("says we keep only a fingerprint and last 4 digits", () => {
    const text = JSON.stringify(privacyNotice("nin"));
    expect(text).toContain("last 4 digits of your NIN");
    expect(text).toContain("never sell your data");
  });
});
