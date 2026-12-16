import { describe, expect, it } from "vitest";
import type { CreditReport, ReportAccount } from "@/domain/credit";
import { sampleReport } from "@/server/adapters/bureau/sample-data";
import { generateTips, IMPACT_ORDER } from "./engine";
import { scoreFactors } from "./factors";
import { GOALS } from "./goals";
import { findFindings, MANY_SEARCHES, onTimeMonths, type FindingType } from "./rules";
import { scoreStages } from "./stages";
import { fill, TIP_TEMPLATES } from "./templates";

const mixed = () => sampleReport("sample-mixed", "c1") as CreditReport;
const thin = () => sampleReport("sample-thin", "c1") as CreditReport;
const types = (r: CreditReport | null, goal: Parameters<typeof findFindings>[0]["goal"] = null) =>
  findFindings({ report: r, goal }).map((f) => f.type);

function withAccount(r: CreditReport, patch: Partial<ReportAccount>): CreditReport {
  const base = r.accounts.find((a) => a.id === "acc-thin-phone") ?? r.accounts[0]!;
  return {
    ...r,
    accounts: [...r.accounts, { ...base, id: "extra", lenderName: "Lender Z (example)", ...patch }],
  };
}

describe("rules: every finding type", () => {
  it("late payment in the last 12 months, with on-time months since", () => {
    const f = findFindings({ report: mixed(), goal: null }).find(
      (x) => x.type === "late_payment_12m",
    );
    expect(f).toEqual({
      type: "late_payment_12m",
      accountId: "acc-mixed-phone",
      lender: "Lender A",
      lateCount: 1,
      lastLateMonth: "August 2026",
      onTimeSince: 3,
    });
  });
  it("record that doesn't match you", () => {
    expect(findFindings({ report: mixed(), goal: null })).toContainEqual({
      type: "record_mismatch",
      accountId: "acc-mixed-unknown",
      lender: "Lender C",
      accountType: "personal loan",
      fields: "address",
    });
  });
  it("no credit history: no file at all, or no accounts", () => {
    expect(types(null)).toEqual(["no_credit_history"]);
    expect(types({ ...thin(), accounts: [] })).toContain("no_credit_history");
    expect(types(thin())).not.toContain("no_credit_history");
  });
  it("no credit history when the only account isn't theirs", () => {
    const onlyUnknown = {
      ...mixed(),
      accounts: mixed().accounts.filter((a) => a.id === "acc-mixed-unknown"),
    };
    expect(types(onlyUnknown)).toEqual(
      expect.arrayContaining(["record_mismatch", "no_credit_history"]),
    );
  });
  it("account in default or written off", () => {
    expect(types(withAccount(thin(), { status: "in_default" }))).toContain("account_unpaid");
    expect(types(withAccount(thin(), { status: "written_off" }))).toContain("account_unpaid");
  });
  it(`many lender searches: ${MANY_SEARCHES} or more in 6 months`, () => {
    const r = mixed();
    expect(types(r)).not.toContain("many_searches_6m"); // Amaka has 2
    r.enquiries.push({
      id: "e3",
      lenderName: "Lender Q (example)",
      enquiryDate: "2026-10-10",
      purpose: "loan_application",
    });
    expect(findFindings({ report: r, goal: null })).toContainEqual({
      type: "many_searches_6m",
      count: 3,
    });
  });
  it("goal needs a longer record, using the goal's example requirement", () => {
    expect(onTimeMonths(mixed())).toBe(11);
    expect(findFindings({ report: mixed(), goal: "cars" })).toContainEqual({
      type: "goal_needs_longer_record",
      goal: "cars",
      goalNoun: "car finance",
      monthsNeeded: 12,
      monthsHave: 11,
    });
    expect(types(thin(), "phones_laptops")).not.toContain("goal_needs_longer_record"); // 6 ≥ 3
    expect(types(thin(), "solar_power")).not.toContain("goal_needs_longer_record"); // needs nothing
    expect(findFindings({ report: null, goal: "loans_rent" })).toContainEqual(
      expect.objectContaining({ type: "goal_needs_longer_record", monthsHave: 0 }),
    );
  });
  it("covers every finding type that has a template", () => {
    const all: FindingType[] = Object.keys(TIP_TEMPLATES) as FindingType[];
    expect(new Set(IMPACT_ORDER)).toEqual(new Set(all));
  });
});

describe("templates", () => {
  const sample: Record<string, string | number> = {
    lender: "Lender A",
    account_type: "phone financing",
    fields: "address",
    months_needed: 12,
    last_late_month: "August 2026",
    months_have: 8,
    goal: "car finance",
    count: 5,
  };
  it.each(Object.values(TIP_TEMPLATES))("$findingType fills every blank", (t) => {
    expect(fill(t.title, sample)).not.toBeNull();
    expect(fill(t.detail, sample)).not.toBeNull();
    expect(`${fill(t.title, sample)} ${fill(t.detail, sample)}`).not.toMatch(/[{}]/);
  });
  it.each(Object.values(TIP_TEMPLATES))(
    "$findingType never promises a score, an approval or a loan",
    (t) => {
      const text = `${t.title} ${t.detail}`;
      expect(text).not.toMatch(
        /approv|guarantee|you(?:'ll| will) get|will (?:raise|increase|improve|boost)|points? (?:up|higher)|qualify/i,
      );
    },
  );
  it("gives nothing when a blank can't be filled", () => {
    expect(fill("Pay {lender} on time", {})).toBeNull();
    expect(fill("Pay {lender} on time", { lender: "  " })).toBeNull();
  });
  it("matches the spec's example wording", () => {
    expect(fill(TIP_TEMPLATES.many_searches_6m.detail, { count: 5 })).toBe(
      "You've had 5 lender searches in 6 months. Many searches close together can worry lenders.",
    );
    expect(
      fill(TIP_TEMPLATES.goal_needs_longer_record.detail, {
        months_needed: 12,
        months_have: 8,
        goal: "car finance",
      }),
    ).toBe("You need 12 months of on-time payments for car finance. You have 8.");
  });
});

describe("engine", () => {
  it("Amaka (mixed record, goal: loan or rent): record to check first, then the late payment, then the goal", () => {
    const tips = generateTips(findFindings({ report: mixed(), goal: "loans_rent" }));
    expect(tips.map((t) => [t.title, t.state, t.progressCurrent, t.progressTarget])).toEqual([
      ["Check the personal loan with Lender C", "to_do", null, null],
      ["Build 12 months of on-time payments", "in_progress", 11, 12],
      ["Pay Lender A on time for the next 3 months", "done", 3, 3],
    ]);
    expect(tips[0]?.detail).toBe(
      "The address on it doesn't match yours. If it isn't yours, raise a dispute and we'll help you ask CRC to check it.",
    );
  });
  it("Tunde (thin file, goal: phone): nothing needed for the phone goal", () => {
    expect(generateTips(findFindings({ report: thin(), goal: "phones_laptops" }))).toEqual([]);
  });
  it("Tunde (thin file, goal: car): build a longer record", () => {
    const tips = generateTips(findFindings({ report: thin(), goal: "cars" }));
    expect(tips.map((t) => t.title)).toEqual(["Build 12 months of on-time payments"]);
    expect(tips[0]?.detail).toBe(
      "You need 12 months of on-time payments for car finance. You have 6.",
    );
  });
  it("Ngozi (no file): start a credit record", () => {
    const tips = generateTips(findFindings({ report: null, goal: null }));
    expect(tips).toEqual([
      expect.objectContaining({
        key: "no_credit_history",
        title: "Start your credit record",
        state: "to_do",
      }),
    ]);
  });
  it("orders by impact: unpaid before late before searches", () => {
    const r = withAccount(mixed(), {
      status: "in_default",
      monthlyHistory: Array(12).fill("none"),
      paymentsLate: 0,
      lastLateDate: null,
      detailsMatch: { name: true, address: true, phone: true },
    });
    const phone = r.accounts.find((a) => a.id === "acc-mixed-phone")!;
    phone.monthlyHistory = [...phone.monthlyHistory.slice(0, 11), "late"]; // late last month: still to do
    r.enquiries.push({
      id: "e3",
      lenderName: "Lender Q (example)",
      enquiryDate: "2026-10-10",
      purpose: "other",
    });
    const order = generateTips(findFindings({ report: r, goal: null })).map((t) => t.findingType);
    expect(order.indexOf("account_unpaid")).toBeLessThan(order.indexOf("late_payment_12m"));
    expect(order.indexOf("late_payment_12m")).toBeLessThan(order.indexOf("many_searches_6m"));
  });
  it("updates progress on the late-payment tip from the report", () => {
    const r = mixed();
    const phone = r.accounts.find((a) => a.id === "acc-mixed-phone")!;
    phone.monthlyHistory = [...phone.monthlyHistory.slice(0, 10), "late", "on_time"];
    const tip = generateTips(findFindings({ report: r, goal: null })).find(
      (t) => t.findingType === "late_payment_12m",
    );
    expect(tip).toMatchObject({ state: "in_progress", progressCurrent: 1, progressTarget: 3 });
  });
  it("keeps a tip as done when its finding goes away, so progress isn't lost", () => {
    const before = generateTips(findFindings({ report: mixed(), goal: null }));
    const fixed = {
      ...mixed(),
      accounts: mixed().accounts.filter((a) => a.id !== "acc-mixed-unknown"),
    };
    const after = generateTips(findFindings({ report: fixed, goal: null }), before);
    expect(after.find((t) => t.key === "record_mismatch:acc-mixed-unknown")?.state).toBe("done");
    expect(after.at(-1)?.state).toBe("done");
  });
  it("uses stable keys across refreshes", () => {
    const keys = generateTips(findFindings({ report: mixed(), goal: "cars" })).map((t) => t.key);
    expect(keys).toEqual([
      "record_mismatch:acc-mixed-unknown",
      "goal_needs_longer_record",
      "late_payment_12m:acc-mixed-phone",
    ]);
  });
});

describe("factors", () => {
  it("Amaka: payment history and records need action, the rest look good", () => {
    const f = Object.fromEntries(scoreFactors(mixed()).map((x) => [x.id, [x.value, x.status]]));
    expect(f).toEqual({
      payments: ["1 late payment in the last 12 months", "needs_action"],
      records: ["1 record may not be yours", "needs_action"],
      length: ["13 months", "looking_good"],
      searches: ["2 searches in 6 months", "looking_good"],
      owed: ["₦42,000 on 1 account", "looking_good"],
      unpaid: ["None", "looking_good"],
    });
  });
  it("Tunde: short history is nearly there", () => {
    const length = scoreFactors(thin()).find((x) => x.id === "length");
    expect(length).toMatchObject({ value: "6 months", status: "nearly_there" });
  });
  it("Ngozi: explains there's no history yet", () => {
    expect(scoreFactors(null)[0]).toMatchObject({
      value: "No credit history yet",
      status: "needs_action",
    });
  });
});

describe("score stages", () => {
  it("marks where 612 sits and how far the next stage is", () => {
    const stages = scoreStages(612);
    expect(stages.map((s) => s.kind)).toEqual(["passed", "current", "ahead", "ahead"]);
    expect(stages[2]?.title).toBe("Good: 58 points away");
    expect(stages[1]?.text).toMatch(/The lender always decides/);
  });
  it("has no current stage without a score", () => {
    expect(scoreStages(null).every((s) => s.kind === "ahead")).toBe(true);
  });
});

it("goal requirements are labelled as examples in code", () => {
  expect(GOALS.cars.monthsNeeded).toBe(12);
});

it("the template seed migration matches the code templates word for word", async () => {
  const { readFileSync } = await import("node:fs");
  const sql = readFileSync("supabase/migrations/20261217000000_tips_engine.sql", "utf8").replace(
    /''/g,
    "'",
  );
  for (const t of Object.values(TIP_TEMPLATES)) {
    expect(sql).toContain(`'${t.findingType}', ${t.version}, '${t.title}', '${t.detail}'`);
  }
});
