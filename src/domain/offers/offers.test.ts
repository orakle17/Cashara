import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sampleReport } from "@/server/adapters/bureau/sample-data";
import { loanCost, nearestTerm, planCost, type Pricing } from "./cost";
import { checkFit, fitProfile, parseRules, type FitProfile } from "./eligibility";
import { applyLink, HANDOFF_STEPS, handoffText, teamHandoffSteps } from "./handoff";
import { costFor, matchOffers, sortOffers, type OfferProduct } from "./match";
import { CATEGORY_SEARCH, OFFER_CATEGORIES, readSearch, termLabel } from "./search";

const loan: Extract<Pricing, { kind: "loan" }> = {
  kind: "loan",
  minAmount: 50000,
  maxAmount: 1000000,
  minTerm: 3,
  maxTerm: 12,
  monthlyRatePct: 4,
  upfrontFeePct: 1,
  interestMethod: "flat",
};

describe("offer costs", () => {
  it("adds up a plan: deposit plus every monthly payment", () => {
    const c = planCost({
      kind: "plan",
      price: 250000,
      deposit: 50000,
      monthly: 38000,
      termMonths: 6,
    });
    expect(c).toMatchObject({ total: 278000, costOfCredit: 28000, monthly: 38000 });
  });
  it("adds up a loan: fee plus every monthly payment, rounded up to the naira", () => {
    // ₦200,000 over 6 months at 4% a month flat: ₦48,000 interest; 1% fee ₦2,000.
    const c = loanCost(loan, 200000, 6);
    expect(c.monthly).toBe(41334); // 248,000 / 6 = 41,333.33 → 41,334
    expect(c.upfrontFee).toBe(2000);
    expect(c.total).toBe(2000 + 41334 * 6);
    expect(c.total).toBe(c.upfrontFee + c.deposit + c.monthly * c.termMonths);
    expect(c.costOfCredit).toBe(c.total - 200000);
  });
  it("always adds up, for any amount and term", () => {
    for (const amount of [50000, 123457, 999999]) {
      for (let term = 3; term <= 12; term++) {
        const c = loanCost(loan, amount, term);
        expect(c.total).toBe(c.upfrontFee + c.monthly * term);
        expect(c.monthly * term).toBeGreaterThanOrEqual(amount);
      }
    }
  });
  it("uses the nearest term the lender offers", () => {
    expect(nearestTerm(loan, 24)).toBe(12);
    expect(nearestTerm(loan, 1)).toBe(3);
    expect(nearestTerm(loan, 6)).toBe(6);
  });
  it("refuses impossible numbers", () => {
    expect(() => loanCost(loan, -1, 6)).toThrow(RangeError);
    expect(() => loanCost(loan, 1000, 6.5)).toThrow(RangeError);
    expect(() =>
      planCost({ kind: "plan", price: 1, deposit: -1, monthly: 1, termMonths: 1 }),
    ).toThrow(RangeError);
  });
});

const profileOf = (ref: "sample-mixed" | "sample-thin" | "sample-no-file") =>
  fitProfile(sampleReport(ref, "c"));

describe("fit labels", () => {
  const base: FitProfile = {
    hasFile: true,
    score: 700,
    onTimeMonths: 14,
    late12m: 0,
    unpaidAccounts: 0,
    recordsToCheck: 0,
  };
  it("says Likely approval with room to spare", () => {
    expect(checkFit({ minOnTimeMonths: 12, maxLate12m: 0, minScore: 650 }, base).label).toBe(
      "likely",
    );
  });
  it("says Good chance when close on a rule", () => {
    expect(checkFit({ minOnTimeMonths: 13 }, base).label).toBe("good_chance");
    expect(checkFit({ minScore: 690 }, base).label).toBe("good_chance");
    expect(checkFit({ maxLate12m: 1 }, { ...base, late12m: 1 }).label).toBe("good_chance");
  });
  it("says Not yet with the reason and how far away", () => {
    const fit = checkFit({ minOnTimeMonths: 12 }, { ...base, onTimeMonths: 8 });
    expect(fit.label).toBe("not_yet");
    expect(fit.reason).toBe("You have 8 of 12 months of on-time payments");
    expect(checkFit({ maxLate12m: 0 }, { ...base, late12m: 2 }).reason).toBe(
      "You've had 2 late payments in 12 months. They accept none",
    );
    expect(checkFit({ noUnpaidAccounts: true }, { ...base, unpaidAccounts: 1 }).reason).toBe(
      "You have an account that isn't paid as agreed",
    );
    expect(checkFit({ minScore: 720 }, base).reason).toBe(
      "Your score is 700. They usually look for 720 or more",
    );
  });
  it("lists what the lender asks for itself, without guessing", () => {
    const fit = checkFit({ asks: ["income", "employment"] }, base);
    expect(fit.label).toBe("likely");
    expect(fit.lenderAsks).toEqual([
      "The lender will also ask about your income.",
      "The lender will also ask about your job.",
    ]);
  });
  it("works for Amaka (mixed record)", () => {
    const p = profileOf("sample-mixed");
    expect(p).toMatchObject({ hasFile: true, score: 612, late12m: 1, recordsToCheck: 1 });
    expect(
      checkFit({ minOnTimeMonths: 6, maxLate12m: 1, noUnpaidAccounts: true }, p).label,
    ).not.toBe("not_yet");
    expect(checkFit({ maxLate12m: 0 }, p).label).toBe("not_yet");
  });
  it("works for Tunde (thin file)", () => {
    const p = profileOf("sample-thin");
    expect(p.hasFile).toBe(true);
    expect(p.late12m).toBe(0);
    expect(checkFit({}, p).label).toBe("likely");
  });
  it("works for Ngozi (no credit file): starter products fit, others say why not", () => {
    const p = profileOf("sample-no-file");
    expect(p).toMatchObject({ hasFile: false, score: null });
    expect(checkFit({}, p).label).toBe("likely");
    expect(checkFit({ minOnTimeMonths: 3 }, p).reason).toMatch(/don't have a credit record yet/);
    expect(checkFit({ minScore: 600 }, p).label).toBe("not_yet");
  });
  it("reads rules saved as JSON, dropping anything unknown", () => {
    expect(
      parseRules({ minOnTimeMonths: 6, maxLate12m: 0, junk: 1, asks: ["income", "x"] }),
    ).toEqual({
      minOnTimeMonths: 6,
      maxLate12m: 0,
      asks: ["income"],
    });
    expect(parseRules({ minScore: -5, minOnTimeMonths: 2.5 })).toEqual({});
    expect(parseRules(null)).toEqual({});
  });
});

describe("searching", () => {
  it("asks something sensible for every category", () => {
    for (const c of OFFER_CATEGORIES) {
      const s = CATEGORY_SEARCH[c];
      expect(s.purposes.length).toBeGreaterThan(1);
      expect(s.amounts).toHaveLength(4);
      expect(s.plans || s.terms.length > 0).toBe(true);
    }
  });
  it("reads a good search, with pay and spending optional", () => {
    const r = readSearch("loans_rent", { purpose: "rent", amount: "250000", term: "6" });
    expect(r).toEqual({
      ok: true,
      search: {
        category: "loans_rent",
        purpose: "rent",
        amount: 250000,
        termMonths: 6,
        takeHome: null,
        spending: null,
      },
    });
    const other = readSearch("loans_rent", {
      purpose: "rent",
      amount: "other",
      otherAmount: "₦320,000",
      term: "6",
      takeHome: "180,000",
      spending: "90000",
    });
    expect(other.ok && other.search).toMatchObject({
      amount: 320000,
      takeHome: 180000,
      spending: 90000,
    });
  });
  it("says what's missing in plain words", () => {
    const r = readSearch("loans_rent", {
      amount: "other",
      otherAmount: "lots",
      term: "7",
      takeHome: "x",
    });
    expect(r.ok).toBe(false);
    if (!r.ok)
      expect(Object.keys(r.errors).sort()).toEqual(["amount", "purpose", "takeHome", "term"]);
  });
  it("doesn't ask plans for a term", () => {
    const r = readSearch("phones_laptops", { purpose: "phone", amount: "300000" });
    expect(r.ok && r.search.termMonths).toBe(null);
  });
  it("writes terms plainly", () => {
    expect([3, 12, 18, 24].map(termLabel)).toEqual(["3 months", "1 year", "18 months", "2 years"]);
  });
});

const partner = {
  id: "pa",
  name: "Lender A (example)",
  licenceNumber: "[licence]",
  regulator: "CBN",
};
const products: OfferProduct[] = [
  {
    id: "cheap-strict",
    name: "Salary loan",
    description: null,
    category: "loans_rent",
    partner,
    pricing: { ...loan, monthlyRatePct: 2 },
    rules: { minOnTimeMonths: 24 },
    isExample: true,
  },
  {
    id: "dear-easy",
    name: "Personal loan",
    description: null,
    category: "loans_rent",
    partner,
    pricing: loan,
    rules: {},
    isExample: true,
  },
  {
    id: "small",
    name: "Mini loan",
    description: null,
    category: "loans_rent",
    partner,
    pricing: { ...loan, maxAmount: 100000 },
    rules: {},
    isExample: true,
  },
  {
    id: "phone",
    name: "Phone plan",
    description: null,
    category: "phones_laptops",
    partner,
    pricing: { kind: "plan", price: 250000, deposit: 50000, monthly: 38000, termMonths: 6 },
    rules: {},
    isExample: true,
  },
];

describe("matching offers", () => {
  const profile: FitProfile = {
    hasFile: true,
    score: 650,
    onTimeMonths: 8,
    late12m: 0,
    unpaidAccounts: 0,
    recordsToCheck: 0,
  };
  const search = {
    category: "loans_rent" as const,
    purpose: "rent",
    amount: 300000,
    termMonths: 6,
    takeHome: 200000,
    spending: 100000,
  };
  it("shows the category's offers that lend the amount, best fit first", () => {
    const { offers, outsideAmount } = matchOffers(products, search, profile);
    expect(offers.map((o) => o.product.id)).toEqual(["dear-easy", "cheap-strict"]);
    expect(outsideAmount).toBe(1);
    expect(offers[1]?.fit.label).toBe("not_yet");
  });
  it("sorts by lowest total or monthly when asked", () => {
    const { offers } = matchOffers(products, search, profile, "total");
    expect(offers.map((o) => o.product.id)).toEqual(["cheap-strict", "dear-easy"]);
    expect(sortOffers(offers, "monthly")[0]?.product.id).toBe("cheap-strict");
  });
  it("works out what's left each month only when pay and spending are both given", () => {
    const { offers } = matchOffers(products, search, profile);
    expect(offers[0]?.leftEachMonth).toBe(200000 - 100000 - (offers[0]?.cost.monthly ?? 0));
    const none = matchOffers(products, { ...search, takeHome: null }, profile);
    expect(none.offers[0]?.leftEachMonth).toBeNull();
  });
  it("says when it shows a different term", () => {
    const { offers } = matchOffers(products, { ...search, termMonths: 24 }, profile);
    expect(offers[0]?.termNote).toBe("Lender A lends over 3 to 12 months, so this shows 12.");
  });
  it("every offer has a total", () => {
    for (const c of OFFER_CATEGORIES) {
      const { offers } = matchOffers(
        products,
        { ...search, category: c, termMonths: CATEGORY_SEARCH[c].plans ? null : 6 },
        profile,
      );
      for (const o of offers) expect(o.cost.total).toBeGreaterThan(0);
    }
  });
});

describe("hand-offs", () => {
  it("match the database's allowed steps", () => {
    const sql = readFileSync("supabase/migrations/20261222000000_offers.sql", "utf8");
    const start = sql.indexOf("function public.referral_step_allowed");
    const body = sql.slice(start, sql.indexOf("$$;", start));
    const pairs = [...body.matchAll(/\('(\w+)', '(\w+)'\)/g)].map((m) => [m[1], m[2]]);
    expect(pairs).toEqual(HANDOFF_STEPS.map(([a, b]) => [a, b]));
  });
  it("let the team record only forward steps", () => {
    expect(teamHandoffSteps("sent")).toEqual(["approved", "declined"]);
    expect(teamHandoffSteps("approved")).toEqual(["funded", "declined"]);
    expect(teamHandoffSteps("funded")).toEqual([]);
  });
  it("credit every outcome to the lender, never to Cashara", () => {
    for (const s of ["approved", "declined", "funded"] as const) {
      expect(handoffText(s, "Lender A").label).toContain("Lender A");
    }
    for (const s of ["sent", "approved", "declined", "funded", "withdrawn"] as const) {
      const { label, explain } = handoffText(s, "Lender A");
      expect(`${label} ${explain}`).not.toMatch(/pre-?approved|you('re| are) approved|guarantee/i);
    }
  });
  it("put only the reference in the apply link, over https", () => {
    expect(applyLink("https://lender.example/apply?ref={ref}", "CSH-ABCDE12345")).toBe(
      "https://lender.example/apply?ref=CSH-ABCDE12345",
    );
    expect(applyLink("https://lender.example/apply", "CSH-ABCDE12345")).toBe(
      "https://lender.example/apply?ref=CSH-ABCDE12345",
    );
    expect(() => applyLink("http://lender.example/apply", "CSH-1")).toThrow();
  });
});

describe("admin forms", () => {
  it("checks partners, and keeps examples labelled", async () => {
    const { readPartnerForm } = await import("./admin-forms");
    expect(
      readPartnerForm({ name: "Lender Z (example)", type: "lender", status: "example" }).ok,
    ).toBe(true);
    const unlabelled = readPartnerForm({ name: "Lender Z", type: "lender", status: "example" });
    expect(!unlabelled.ok && unlabelled.errors.name).toMatch(/end in "\(example\)"/);
    const noLicence = readPartnerForm({
      name: "Real Lender Ltd",
      type: "lender",
      status: "active",
      licence_number: "[licence number]",
    });
    expect(!noLicence.ok && noLicence.errors.licence_number).toMatch(
      /licence number and regulator/,
    );
  });
  it("checks products and builds their rules", async () => {
    const { readProductForm } = await import("./admin-forms");
    const loanForm = {
      name: "Personal loan",
      partner_id: "p",
      category: "loans_rent",
      pricing: "loan",
      min_amount: "50,000",
      max_amount: "1,000,000",
      min_term: "3",
      max_term: "12",
      monthly_rate_pct: "4",
      upfront_fee_pct: "1",
      interest_method: "flat",
      rule_minOnTimeMonths: "6",
      rule_noUnpaidAccounts: "on",
      ask_income: "on",
      apply_url: "https://lender.example/apply?ref={ref}",
      active: "on",
    };
    const ok = readProductForm(loanForm);
    expect(ok.ok && ok.row).toMatchObject({
      min_amount: 50000,
      max_amount: 1000000,
      monthly_rate_pct: 4,
      rules: { minOnTimeMonths: 6, noUnpaidAccounts: true, asks: ["income"] },
    });
    const bad = readProductForm({
      ...loanForm,
      max_amount: "10",
      apply_url: "http://x",
      rule_minScore: "900",
    });
    expect(!bad.ok && Object.keys(bad.errors).sort()).toEqual([
      "apply_url",
      "max_amount",
      "rule_minScore",
    ]);
    const plan = readProductForm({
      name: "Phone plan",
      partner_id: "p",
      category: "phones_laptops",
      pricing: "plan",
      amount: "250000",
      deposit: "0",
      monthly: "10000",
      term_months: "6",
    });
    expect(!plan.ok && plan.errors.monthly).toMatch(/less than the price/);
  });
});

describe("goal preview", () => {
  it("counts the goal's offers and finds the lowest total for a typical amount", async () => {
    const { goalPreview } = await import("./match");
    const g = goalPreview(products, "loans_rent", { amount: 250000, termMonths: 6 });
    expect(g).toMatchObject({ offers: 3, examples: true, amount: 250000, termMonths: 6 });
    expect(g.lowestTotal).toBe(
      Math.min(...products.slice(0, 2).map((p) => costFor(p, 250000, 6)!.cost.total)),
    );
    expect(goalPreview(products, "cars", { amount: 1, termMonths: null })).toMatchObject({
      offers: 0,
      lowestTotal: null,
      examples: false,
    });
  });
});

describe("repayment terms", () => {
  it("go beyond a year wherever lenders lend for longer", () => {
    expect(Math.max(...CATEGORY_SEARCH.loans_rent.terms)).toBe(36);
    expect(Math.max(...CATEGORY_SEARCH.business.terms)).toBe(60);
    expect(Math.max(...CATEGORY_SEARCH.cars.terms)).toBe(72);
    expect(Math.max(...CATEGORY_SEARCH.homes.terms)).toBe(300);
    expect(termLabel(300)).toBe("25 years");
    const r = readSearch("loans_rent", { purpose: "rent", amount: "250000", term: "24" });
    expect(r.ok && r.search.termMonths).toBe(24);
  });
});

describe("interest on what's still owed", () => {
  const home = {
    ...loan,
    minAmount: 1000000,
    maxAmount: 50000000,
    maxTerm: 300,
    monthlyRatePct: 1.8,
    upfrontFeePct: 1,
  };
  it("works out equal monthly payments the way car and home lenders do", () => {
    // ₦5,000,000 at 1.8% a month over 5 years, interest on what's still owed.
    const c = loanCost({ ...home, interestMethod: "reducing" }, 5000000, 60);
    const r = 0.018;
    expect(c.monthly).toBe(Math.ceil((5000000 * r) / (1 - Math.pow(1 + r, -60))));
    expect(c.monthly).toBe(136960);
    expect(c.total).toBe(50000 + 136960 * 60);
    expect(c.total).toBe(c.upfrontFee + c.monthly * c.termMonths);
  });
  it("costs less in total than flat interest at the same rate", () => {
    const flat = loanCost({ ...home, interestMethod: "flat" }, 5000000, 60);
    const reducing = loanCost({ ...home, interestMethod: "reducing" }, 5000000, 60);
    expect(flat.total).toBe(50000 + 173334 * 60);
    expect(reducing.total).toBeLessThan(flat.total);
  });
  it("still adds up for every term, and repays at least the amount", () => {
    for (let term = 1; term <= 300; term += 13) {
      const c = loanCost({ ...home, interestMethod: "reducing" }, 3000000, term);
      expect(c.total).toBe(c.upfrontFee + c.monthly * term);
      expect(c.monthly * term).toBeGreaterThanOrEqual(3000000);
    }
  });
  it("handles a 0% loan", () => {
    const c = loanCost(
      { ...home, interestMethod: "reducing", monthlyRatePct: 0, upfrontFeePct: 0 },
      1200000,
      12,
    );
    expect(c).toMatchObject({ monthly: 100000, total: 1200000, costOfCredit: 0 });
  });
});

describe("credit builder products in admin", () => {
  it("must report to CRC, sit in their own category, and add up", async () => {
    const { readProductForm } = await import("./admin-forms");
    const form = {
      name: "Credit builder",
      partner_id: "p",
      category: "credit_builder",
      pricing: "builder",
      amount: "60,000",
      monthly: "5,500",
      term_months: "12",
      fee_amount: "0",
      reports_to_crc: "on",
    };
    const ok = readProductForm(form);
    expect(ok.ok && ok.row).toMatchObject({
      pricing: "builder",
      amount: 60000,
      monthly: 5500,
      term_months: 12,
      reports_to_crc: true,
    });
    const noCrc = readProductForm({ ...form, reports_to_crc: "" });
    expect(!noCrc.ok && noCrc.errors.reports_to_crc).toMatch(/must report every payment to CRC/);
    const wrongCategory = readProductForm({ ...form, category: "loans_rent" });
    expect(!wrongCategory.ok && wrongCategory.errors.pricing).toBeDefined();
    const short = readProductForm({ ...form, monthly: "1,000" });
    expect(!short.ok && short.errors.monthly).toMatch(/less than the amount held/);
  });
});
