import { describe, expect, it } from "vitest";
import { budgetCalc, loanCalc, planCalc } from "./calculators";

const ok = <T>(r: { ok: true; result: T } | { ok: false; errors: Record<string, string> }): T => {
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.result;
};

describe("loan cost calculator", () => {
  it("works out a flat-rate loan (the example in the Borrowing safely guide)", () => {
    const r = ok(loanCalc({ amount: "120,000", rate: "5", months: "6", method: "flat" }));
    expect(r.monthly).toBe(26_000);
    expect(r.total).toBe(156_000);
    expect(r.cost).toBe(36_000);
    expect(r.otherMethodTotal).toBe(141_858);
  });
  it("works out a reducing-rate loan the same way as offers", () => {
    const r = ok(loanCalc({ amount: "₦120,000", rate: "5%", months: "6", method: "reducing" }));
    expect(r.monthly).toBe(23_643);
    expect(r.total).toBe(141_858);
    expect(r.otherMethodTotal).toBe(156_000);
  });
  it("adds one-off fees to the total", () => {
    const r = ok(
      loanCalc({ amount: "100000", rate: "4", months: "4", method: "flat", fees: "2,500" }),
    );
    // Interest 100,000 × 4% × 4 = 16,000; 116,000 / 4 = 29,000 a month.
    expect(r.monthly).toBe(29_000);
    expect(r.fees).toBe(2_500);
    expect(r.total).toBe(118_500);
    expect(r.cost).toBe(18_500);
  });
  it("divides a yearly rate by 12", () => {
    const yearly = ok(loanCalc({ amount: "1200000", rate: "36", ratePer: "year", months: "12" }));
    const monthly = ok(loanCalc({ amount: "1200000", rate: "3", months: "12" }));
    expect(yearly).toEqual(monthly);
    // Flat: 1,200,000 × 3% × 12 = 432,000 interest.
    expect(yearly.total).toBe(1_632_000);
  });
  it("handles a zero rate", () => {
    const r = ok(loanCalc({ amount: "90000", rate: "0", months: "3", method: "reducing" }));
    expect(r.monthly).toBe(30_000);
    expect(r.cost).toBe(0);
  });
  it("explains what's missing or wrong, in plain words", () => {
    const r = loanCalc({ amount: "", rate: "abc", months: "0", fees: "-5" });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.amount).toBe("Enter an amount.");
    expect(r.errors.rate).toMatch(/like 5 or 4.5/);
    expect(r.errors.months).toMatch(/1 to 360/);
    expect(r.errors.fees).toMatch(/numbers only/);
    expect(loanCalc({ amount: "0", rate: "5", months: "3" }).ok).toBe(false);
    expect(loanCalc({ amount: "1000", rate: "101", months: "3" }).ok).toBe(false);
    expect(loanCalc({ amount: "1000", rate: "101", ratePer: "year", months: "3" }).ok).toBe(true);
  });
});

describe("pay small small plan calculator", () => {
  it("adds the deposit and every monthly payment", () => {
    const r = ok(
      planCalc({ price: "250,000", deposit: "50,000", monthly: "38,000", planMonths: "6" }),
    );
    expect(r.total).toBe(278_000);
    expect(r.extra).toBe(28_000);
  });
  it("treats an empty deposit as none, and never shows a negative extra", () => {
    const r = ok(planCalc({ price: "100000", monthly: "9000", planMonths: "10" }));
    expect(r.total).toBe(90_000);
    expect(r.extra).toBe(0);
  });
  it("needs the price, monthly payment and months", () => {
    const r = planCalc({});
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["monthly", "planMonths", "price"]);
  });
});

describe("budget calculator", () => {
  it("adds up money in and out, and what's left", () => {
    const r = ok(
      budgetCalc({
        pay: "250,000",
        otherIncome: "30,000",
        rent: "60,000",
        food: "70,000",
        transport: "25,000",
        data: "8,000",
        repayments: "42,000",
        savings: "20,000",
      }),
    );
    expect(r.income).toBe(280_000);
    expect(r.spending).toBe(225_000);
    expect(r.left).toBe(55_000);
    expect(r.repaymentShare).toBe(15);
  });
  it("shows a gap below zero when spending is more than pay", () => {
    const r = ok(budgetCalc({ pay: "100000", rent: "80000", food: "45000" }));
    expect(r.left).toBe(-25_000);
    expect(r.repaymentShare).toBe(0);
  });
  it("needs take-home pay; other boxes can be empty", () => {
    expect(budgetCalc({ rent: "1000" }).ok).toBe(false);
    const zero = ok(budgetCalc({ pay: "0" }));
    expect(zero.repaymentShare).toBeNull();
    const bad = budgetCalc({ pay: "1000", food: "lots" });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors.food).toMatch(/numbers only/);
  });
});
