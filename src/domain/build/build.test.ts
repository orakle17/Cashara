import { describe, expect, it } from "vitest";
import { builderCost } from "@/domain/offers/cost";
import { fitProfile } from "@/domain/offers/eligibility";
import { sampleReport } from "@/server/adapters/bureau/sample-data";
import { buildHeading, buildProgress, HOW_IT_WORKS } from "./build";

const profile = (ref: "sample-mixed" | "sample-thin" | "sample-no-file") =>
  fitProfile(sampleReport(ref, "c"));

describe("credit builder cost", () => {
  it("adds up: monthly × term + fee, the locked amount back, and the difference is the cost", () => {
    const c = builderCost({
      kind: "builder",
      locked: 60000,
      monthly: 5500,
      termMonths: 12,
      fee: 1000,
    });
    expect(c).toMatchObject({
      total: 67000,
      returned: 60000,
      costOfCredit: 7000,
      monthly: 5500,
      termMonths: 12,
    });
  });
  it("refuses impossible numbers", () => {
    expect(() =>
      builderCost({ kind: "builder", locked: 60000, monthly: -1, termMonths: 12, fee: 0 }),
    ).toThrow(RangeError);
    expect(() =>
      builderCost({ kind: "builder", locked: 60000, monthly: 5000, termMonths: 0, fee: 0 }),
    ).toThrow(RangeError);
  });
});

describe("the Build tab", () => {
  it("speaks to each kind of record", () => {
    expect(buildHeading(profile("sample-no-file")).title).toBe("Start your credit record");
    expect(buildHeading(profile("sample-thin")).title).toBe("Build a longer record");
    expect(buildHeading(profile("sample-mixed")).title).toBe("Rebuild with on-time payments");
  });
  it("shows progress towards a goal that needs a record", () => {
    expect(buildProgress(profile("sample-no-file"), "cars")).toEqual({
      months: 0,
      towardsGoal: { need: 12, goal: "car finance" },
    });
    expect(buildProgress(profile("sample-thin"), "solar_power").towardsGoal).toBeNull();
    expect(buildProgress(profile("sample-thin"), null).towardsGoal).toBeNull();
  });
  it("never promises a score", () => {
    for (const [title, text] of HOW_IT_WORKS) {
      expect(`${title} ${text}`).not.toMatch(
        /guarantee|will (raise|increase|improve) your score|approved/i,
      );
    }
  });
});
