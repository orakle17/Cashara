import { describe, expect, it } from "vitest";
import { consentView, sortConsents, type ConsentRow } from "./consents";
import {
  buildExport,
  EXPORT_SECTIONS,
  exportFileName,
  fieldLabel,
  type ExportInput,
} from "./export";

const pull: ConsentRow = {
  id: "c1",
  type: "credit_report_pull",
  wordingVersion: "report-pull-v0-draft",
  wordingText: "I agree…",
  grantedAt: "2026-12-12T09:00:00Z",
  withdrawnAt: null,
};
const dispute = (status: string): ConsentRow => ({
  ...pull,
  id: `d-${status}`,
  type: "dispute_to_crc",
  dispute: { status, record: "Personal loan · Lender C", sentAt: "2026-12-14T09:00:00Z" },
});

describe("consent cards", () => {
  it("lets people withdraw the report consent, explaining what happens", () => {
    const v = consentView(pull);
    expect(v).toMatchObject({
      canWithdraw: true,
      current: true,
      status: "On since 12 December 2026",
    });
    expect(v.withdrawExplain).toMatch(/stop asking CRC/);
    expect(v.withdrawExplain).toMatch(/delete your account/);
  });
  it("shows withdrawn consents with their date and no button", () => {
    const v = consentView({ ...pull, withdrawnAt: "2026-12-15T09:00:00Z" });
    expect(v).toMatchObject({
      canWithdraw: false,
      current: false,
      status: "Withdrawn on 15 December 2026",
    });
  });
  it("lets a dispute consent be withdrawn only before the dispute goes to CRC", () => {
    expect(consentView(dispute("submitted")).canWithdraw).toBe(true);
    expect(consentView(dispute("preparing_letter")).canWithdraw).toBe(true);
    const sent = consentView(dispute("sent_to_bureau"));
    expect(sent.canWithdraw).toBe(false);
    expect(sent.status).toBe("Sent to CRC on 14 December 2026");
    expect(sent.cannotWithdraw).toMatch(/already with CRC/);
    expect(consentView(dispute("resolved_corrected")).canWithdraw).toBe(false);
    expect(consentView(dispute("submitted")).about).toBe("About: Personal loan · Lender C.");
  });
  it("keeps the exact wording and version", () => {
    expect(consentView(pull)).toMatchObject({
      wordingText: "I agree…",
      wordingVersion: "report-pull-v0-draft",
    });
  });
  it("lists current consents first, newest first", () => {
    const rows = [
      { ...pull, id: "old", grantedAt: "2026-12-01T00:00:00Z" },
      {
        ...pull,
        id: "gone",
        withdrawnAt: "2026-12-20T00:00:00Z",
        grantedAt: "2026-12-19T00:00:00Z",
      },
      { ...pull, id: "new", grantedAt: "2026-12-10T00:00:00Z" },
    ];
    expect(sortConsents(rows).map((r) => r.id)).toEqual(["new", "old", "gone"]);
  });
});

describe("data download", () => {
  const input: ExportInput = {
    generatedAt: "2026-12-19T10:00:00Z",
    profile: { full_name: "Example Person", phone: "+2348031234567", user_id: "u1" },
    identityChecks: [{ id_type: "nin", id_last4: "6789", id_hash: "a".repeat(64), user_id: "u1" }],
    consents: [{ type: "credit_report_pull", wording_text: "I agree…" }],
    reports: [{ score: 612, raw_report_encrypted: "\\xdead" }],
    accounts: [{ lender_name: "Lender A (example)" }],
    searches: [],
    scoreHistory: [],
    goals: [],
    tips: [],
    tipFeedback: [],
    disputes: [],
    disputeSteps: [],
    notifications: [],
    referrals: [],
  };
  it("has every section", () => {
    const data = buildExport(input);
    expect(Object.keys(data.sections)).toEqual(EXPORT_SECTIONS.map(([key]) => key));
    expect(data.sections.profile[0]).toMatchObject({
      full_name: "Example Person",
      phone: "+2348031234567",
    });
  });
  it("never carries the coded fingerprint, the encrypted report or internal ids", () => {
    const text = JSON.stringify(buildExport(input));
    expect(text).not.toContain("id_hash");
    expect(text).not.toContain("a".repeat(64));
    expect(text).not.toContain("raw_report_encrypted");
    expect(text).not.toContain("user_id");
    expect(text).toContain('"id_last4":"6789"');
  });
  it("says team notes aren't included", () => {
    expect(buildExport(input).about).toMatch(
      /team writes while handling a dispute are not included/,
    );
  });
  it("names the file and labels fields plainly", () => {
    expect(exportFileName("2026-12-19T10:00:00Z")).toBe("cashara-my-data-2026-12-19.json");
    expect(fieldLabel("pulled_at")).toBe("Pulled at");
  });
});
