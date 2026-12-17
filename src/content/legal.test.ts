import { describe, expect, it } from "vitest";
import {
  CURRENT_REPORT_PULL_CONSENT,
  disputeConsentText,
  handoffConsentText,
  pilotShareConsentText,
  privacyNotice,
  REPORT_PULL_CONSENTS,
  reportPullConsentText,
  SHARED_REPORT_DISPUTE_CONSENT,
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
  it("keeps every version, word for word as people saw it", () => {
    expect(Object.keys(REPORT_PULL_CONSENTS)).toContain("report-pull-v0-draft");
    expect(reportPullConsentText("bvn", "report-pull-v0-draft")).toMatch(
      /^I agree that \[Company name\]/,
    );
  });
  it("names Cardozer Global Ltd in every current consent", () => {
    expect(reportPullConsentText("nin")).toMatch(
      /^I agree that Cardozer Global Ltd, which runs Cashara/,
    );
    expect(disputeConsentText("nin")).toContain("Cardozer Global Ltd");
    expect(disputeConsentText("nin", SHARED_REPORT_DISPUTE_CONSENT)).toContain(
      "Cardozer Global Ltd",
    );
    expect(pilotShareConsentText()).toContain("Cardozer Global Ltd");
    expect(disputeConsentText("nin", "dispute-v0-draft")).toContain("[Company name]");
    expect(pilotShareConsentText("pilot-share-v0-draft")).toContain("[Company name]");
  });
});

describe("hand-off consent", () => {
  it("names the partner, says only a reference is shared, and that Cashara may be paid", () => {
    const text = handoffConsentText({ partner: "Lender A", product: "Personal loan" });
    expect(text).toContain("Lender A's website to apply for their Personal loan");
    expect(text).toContain("Cardozer Global Ltd");
    expect(text).toContain("a reference number linked to me");
    expect(text).toContain("doesn't send Lender A my name, phone number or credit report");
    expect(text).toContain("Cashara may be paid");
    expect(text).not.toMatch(/approv|guarantee/i);
  });
});

describe("lender check consent", () => {
  it("names the lender, lists exactly what's sent, and says it isn't an application", async () => {
    const { preapprovalConsentText } = await import("./legal");
    const text = preapprovalConsentText({
      partner: "Lender A",
      sends: ["Your name and phone number", "A summary of your credit report."],
    });
    expect(text).toContain("may send Lender A the following");
    expect(text).toContain("Your name and phone number; A summary of your credit report.");
    expect(text).toContain("This isn't an application");
    expect(text).not.toMatch(/approv|guarantee/i);
  });
});

describe("privacy notice", () => {
  it("names the company and its RC number", () => {
    expect(JSON.stringify(privacyNotice("bvn"))).toContain("Cardozer Global Ltd (RC 1882957)");
  });
  it("says we keep only a fingerprint and last 4 digits", () => {
    const text = JSON.stringify(privacyNotice("nin"));
    expect(text).toContain("last 4 digits of your NIN");
    expect(text).toContain("never sell your data");
  });
});
