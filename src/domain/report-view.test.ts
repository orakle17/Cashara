import { describe, expect, it } from "vitest";
import { sampleReport } from "@/server/adapters/bureau/sample-data";
import type { CreditReport, ReportAccount } from "./credit";
import {
  accountView,
  homeFeed,
  initials,
  recentSearches,
  searchView,
  stripMonths,
} from "./report-view";

const mixed = sampleReport("sample-mixed", "c1") as CreditReport;
const thin = sampleReport("sample-thin", "c1") as CreditReport;
const byId = (r: CreditReport, id: string) => r.accounts.find((a) => a.id === id) as ReportAccount;

describe("stripMonths", () => {
  it("covers the 12 months before the pull, oldest first", () => {
    const months = stripMonths("2026-12-01T08:00:00Z");
    expect(months).toHaveLength(12);
    expect(months[0]?.toISOString().slice(0, 7)).toBe("2025-12");
    expect(months[11]?.toISOString().slice(0, 7)).toBe("2026-11");
  });
});

describe("initials", () => {
  it("uses the lender's words, ignoring the example label", () => {
    expect(initials("Lender A (example)")).toBe("LA");
    expect(initials("Bank B (example)")).toBe("BB");
  });
});

describe("accountView: Amaka (mixed record)", () => {
  const phone = accountView(byId(mixed, "acc-mixed-phone"), mixed.pulledAt);
  const salary = accountView(byId(mixed, "acc-mixed-salary"), mixed.pulledAt);
  const unknown = accountView(byId(mixed, "acc-mixed-unknown"), mixed.pulledAt);

  it("describes the phone loan with its late payment", () => {
    expect(phone).toMatchObject({
      title: "Phone financing",
      sub: "Lender A · Open",
      amount: "₦42,000",
      amountLabel: "of ₦120,000",
      note: "1 late (Aug)",
      tone: "late",
      stripLabel: "7 on time and 1 late in the last 12 months",
    });
    expect(phone.months[8]).toEqual({ status: "late", label: "August 2026" });
    expect(phone.facts).toEqual([
      { label: "Opened", value: "April 2026" },
      { label: "Borrowed", value: "₦120,000" },
      { label: "On time", value: "7 of 8" },
      { label: "Last late", value: "August 2026" },
    ]);
    expect(phone.detail).toMatch(/One payment was late, most recently in August 2026/);
  });
  it("praises the closed salary advance without promising anything", () => {
    expect(salary).toMatchObject({
      sub: "Bank B · Closed",
      amountLabel: "paid in full",
      note: "All on time",
      tone: "good",
    });
    expect(salary.facts.at(-1)).toEqual({ label: "Closed", value: "March 2026" });
    expect(salary.detail).not.toMatch(/score will|guarantee|approv/i);
  });
  it("flags the loan that may not be hers", () => {
    expect(unknown).toMatchObject({
      sub: "Lender C · Check this",
      needsCheck: true,
      note: "No payments",
    });
    expect(unknown.facts).toContainEqual({ label: "Doesn't match", value: "Address" });
    expect(unknown.detail).toMatch(/address on this personal loan doesn't match yours/);
  });
});

describe("searchView", () => {
  it("says who searched, when and why, in plain words", () => {
    const view = searchView(mixed.enquiries[1]!);
    expect(view.when).toBe("18 November 2026 · Loan application");
    expect(view.detail).toMatch(/^Bank B looked at your report when you applied for a loan\./);
    expect(view.detail).toMatch(/never adds a search/);
  });
});

describe("homeFeed", () => {
  it("puts the record to check first for Amaka, then the newest events", () => {
    const feed = homeFeed(mixed);
    expect(feed.map((f) => [f.title, f.sub, f.status])).toEqual([
      ["A record to check", "Personal loan · Lender C", "Check"],
      ["Lender search", "Bank B · 18 November", "Search"],
      ["Phone financing payment", "Lender A · November 2026", "On time"],
    ]);
    expect(feed[0]?.target).toEqual({ tab: "accounts", id: "acc-mixed-unknown" });
  });
  it("shows Tunde's on-time payment, and drops searches older than 6 months", () => {
    expect(recentSearches(thin)).toHaveLength(0);
    expect(homeFeed(thin).map((f) => f.title)).toEqual(["Phone financing payment"]);
  });
});
