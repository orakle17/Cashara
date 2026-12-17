import { describe, expect, it } from "vitest";
import { checkLabel, checkSends, isFresh, showsOnReportText } from "@/domain/offers/preapproval";
import { sampleReport } from "@/server/adapters/bureau/sample-data";
import { notificationLink } from "./links";
import { reportChangeNotice, reportChanges } from "./report-changes";

const base = sampleReport("sample-mixed", "c")!;

describe("report changes", () => {
  it("says when it's the first report, and nothing when nothing changed", () => {
    expect(reportChanges(null, base)).toEqual(["Your first credit report from CRC is ready."]);
    expect(reportChanges(base, structuredClone(base))).toEqual([]);
    expect(reportChanges(base, null)).toEqual([]);
  });
  it("describes score, account, late payment, closed and search changes in plain words", () => {
    const next = structuredClone(base);
    next.score = base.score + 12;
    next.accounts[0]!.paymentsLate += 1;
    next.accounts.find((a) => a.status !== "closed")!.status = "closed";
    next.accounts.push({
      ...structuredClone(base.accounts[0]!),
      id: "new",
      lenderName: "Store F (example)",
      accountType: "phone_financing",
      openedOn: "2026-11-01",
    });
    next.enquiries.push({
      id: "e",
      lenderName: "Bank B (example)",
      enquiryDate: "2026-11-20",
      purpose: "loan_application",
    });
    const changes = reportChanges(base, next);
    expect(changes).toContain("Your score went up 12 points.");
    expect(changes).toContain("A new account was added: Phone financing with Store F.");
    expect(changes).toContain("A new lender search: Bank B.");
    expect(changes.some((c) => c.startsWith("A late payment was added"))).toBe(true);
    expect(changes.some((c) => c.endsWith("is now closed."))).toBe(true);
  });
  it("notices an account that's gone, and a score that fell", () => {
    const next = structuredClone(base);
    next.score -= 1;
    next.accounts.pop();
    const changes = reportChanges(base, next);
    expect(changes[0]).toBe("Your score went down 1 point.");
    expect(changes.some((c) => c.startsWith("An account is no longer on your report"))).toBe(true);
  });
  it("makes one short notification", () => {
    expect(reportChangeNotice([])).toBeNull();
    expect(reportChangeNotice(["A", "B", "C"])).toEqual({
      title: "Your report changed",
      body: "A Plus 2 more changes.",
    });
  });
});

describe("lender checks", () => {
  it("are used for 30 days", () => {
    const now = new Date("2026-12-31T00:00:00Z");
    expect(isFresh("2026-12-02T00:00:00Z", now)).toBe(true);
    expect(isFresh("2026-11-30T00:00:00Z", now)).toBe(false);
  });
  it("credit the answer to the lender and never say approved", () => {
    for (const o of ["likely", "unlikely", "not_available"] as const) {
      const { label, explain } = checkLabel(o, "Lender A");
      expect(label).toContain("Lender A");
      expect(`${label} ${explain}`).not.toMatch(/approv|guarantee/i);
    }
    expect(checkLabel("likely", "Lender A").explain).toMatch(/final decision/);
  });
  it("say whether the check shows on the report, honestly", () => {
    expect(showsOnReportText("unknown", "Lender A")).toMatch(/don't know yet/);
    expect(showsOnReportText("no", "Lender A")).toMatch(/doesn't show/);
  });
  it("list what's sent, with the identity number only when the lender needs it", () => {
    expect(checkSends(false, "NIN")).toHaveLength(3);
    expect(checkSends(true, "NIN").at(-1)).toMatch(/NIN.*Cashara doesn't keep it/);
  });
});

describe("notification links", () => {
  it("go to the right place, and never outside the app", () => {
    expect(notificationLink("dispute_update", null)).toBe("/report?tab=disputes");
    expect(notificationLink("offer_update", null)).toBe("/offers");
    expect(notificationLink("system", null, "A credit builder is ready")).toBe("/build");
    expect(notificationLink("reminder", "/welcome/upload")).toBe("/welcome/upload");
    expect(notificationLink("reminder", "https://evil.example")).toBe("/tips");
  });
});
