import { describe, expect, it } from "vitest";
import {
  checkEntry,
  emptyAccount,
  emptyEntry,
  emptySearch,
  lagosToday,
  normaliseEntry,
  parseNaira,
  type PilotEntry,
} from "./entry";
import { filesProblem, MAX_TOTAL_BYTES } from "./files";

const today = "2026-12-17";

function good(): PilotEntry {
  return {
    reportDate: "2026-12-01",
    noFile: false,
    score: "612",
    accounts: [
      {
        ...emptyAccount(),
        accountType: "phone_financing",
        lenderName: "Lender A (example)",
        balance: "₦42,000",
        originalAmount: "120,000",
        openedOn: "2026-01-10",
        paymentsOnTime: "10",
        paymentsLate: "1",
        lastLateDate: "2026-08-05",
        monthlyHistory: [...Array(11).fill("on_time"), "late"],
        nameMatches: true,
        addressMatches: false,
      },
    ],
    searches: [{ ...emptySearch(), lenderName: "Bank B", enquiryDate: "2026-11-02" }],
  };
}

describe("pilot entry", () => {
  it("turns a good entry into a report shaped like a CRC pull", () => {
    const checked = checkEntry(good(), today);
    expect(checked.ok).toBe(true);
    if (!checked.ok || checked.result.kind !== "found") throw new Error("expected a report");
    const { report } = checked.result;
    expect(report).toMatchObject({
      score: 612,
      scoreBand: "fair",
      pulledAt: "2026-12-01T11:00:00.000Z",
    });
    expect(report.accounts[0]).toMatchObject({
      balance: 42000,
      originalAmount: 120000,
      paymentsLate: 1,
      detailsMatch: { name: true, address: false, phone: true },
    });
    expect(report.enquiries[0]).toMatchObject({
      lenderName: "Bank B",
      purpose: "loan_application",
    });
    expect(report.scoreHistory).toEqual([{ score: 612, recordedAt: "2026-12-01T11:00:00.000Z" }]);
  });

  it("accepts a report that says there's no credit file", () => {
    const checked = checkEntry({ ...emptyEntry(), reportDate: "2026-12-01", noFile: true }, today);
    expect(checked).toEqual({ ok: true, result: { kind: "no_file", reportDate: "2026-12-01" } });
    const bad = checkEntry({ ...good(), noFile: true }, today);
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(Object.keys(bad.errors)).toEqual(["score", "accounts", "searches"]);
  });

  it("names each problem in plain words", () => {
    const e = good();
    e.reportDate = "2027-01-01";
    e.score = "900";
    const a = e.accounts[0]!;
    a.balance = "forty";
    a.openedOn = "2026-02-30";
    a.status = "closed";
    a.paymentsLate = "0";
    a.monthlyHistory = [...Array(11).fill("on_time"), "late"];
    e.searches[0]!.enquiryDate = "";
    const checked = checkEntry(e, today);
    expect(checked.ok).toBe(false);
    if (checked.ok) return;
    expect(checked.errors).toMatchObject({
      reportDate: "The report date can't be in the future.",
      score: "Type the score: a number from 300 to 850.",
      "accounts.0.balance": "Type the balance in naira, like 42,000.",
      "accounts.0.openedOn": "Type the date it was opened.",
      "accounts.0.closedOn": "A closed account needs the date it closed.",
      "accounts.0.monthlyHistory": "More late months are ticked than late payments typed.",
      "searches.0.enquiryDate": "Type the date of the search.",
    });
  });

  it("needs the last late date when there are late payments, and dates before the report", () => {
    const e = good();
    e.accounts[0]!.lastLateDate = "";
    e.searches[0]!.enquiryDate = "2026-12-10";
    const checked = checkEntry(e, today);
    expect(checked.ok).toBe(false);
    if (checked.ok) return;
    expect(checked.errors["accounts.0.lastLateDate"]).toBeDefined();
    expect(checked.errors["searches.0.enquiryDate"]).toBe("It can't be after the report date.");
  });

  it("reads saved drafts back safely", () => {
    const back = normaliseEntry({
      score: "600",
      accounts: [{ lenderName: "X", monthlyHistory: ["late"] }],
      junk: 1,
    });
    expect(back.score).toBe("600");
    expect(back.accounts[0]?.lenderName).toBe("X");
    expect(back.accounts[0]?.monthlyHistory).toHaveLength(12);
    expect(back.accounts[0]?.monthlyHistory[0]).toBe("late");
    expect(normaliseEntry(null)).toEqual(emptyEntry());
  });

  it("reads naira amounts however they're typed", () => {
    expect(parseNaira("₦1,200,000")).toBe(1200000);
    expect(parseNaira("N 5000")).toBe(5000);
    expect(parseNaira("12.50")).toBeNull();
    expect(parseNaira("")).toBeNull();
  });

  it("works out today in Lagos", () => {
    expect(lagosToday(new Date("2026-12-16T23:30:00Z"))).toBe("2026-12-17");
  });
});

describe("pilot files", () => {
  it("takes a PDF or up to 5 photos under 4 MB", () => {
    expect(filesProblem([{ type: "application/pdf", size: 200_000 }])).toBeNull();
    expect(filesProblem(Array(5).fill({ type: "image/jpeg", size: 300_000 }))).toBeNull();
    expect(filesProblem([])).toMatch(/Choose your report/);
    expect(filesProblem(Array(6).fill({ type: "image/jpeg", size: 1 }))).toMatch(/up to 5/);
    expect(filesProblem([{ type: "application/zip", size: 10 }])).toMatch(/PDF or photos/);
    expect(filesProblem([{ type: "image/png", size: 0 }])).toMatch(/empty/);
    expect(filesProblem([{ type: "application/pdf", size: MAX_TOTAL_BYTES + 1 }])).toMatch(
      /too big/,
    );
  });
});
