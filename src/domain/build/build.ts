/** The Build tab: what to say to each person about starting or growing their record. */
import type { FitProfile } from "@/domain/offers/eligibility";
import { GOALS, type GoalCategory } from "@/domain/tips/goals";

export interface BuildHeading {
  title: string;
  intro: string;
}

export function buildHeading(p: FitProfile): BuildHeading {
  if (!p.hasFile) {
    return {
      title: "Start your credit record",
      intro:
        "Lenders look for a record of on-time payments. Here's how to start one, even with no loans yet.",
    };
  }
  if (p.late12m > 0 || p.unpaidAccounts > 0) {
    return {
      title: "Rebuild with on-time payments",
      intro: "Each month you pay on time is added to your report. Recent months count the most.",
    };
  }
  return {
    title: "Build a longer record",
    intro: "A longer record of on-time payments opens up more offers, at a lower cost.",
  };
}

export interface BuildProgress {
  months: number;
  /** "5 of 12 months for a car loan", when the goal needs a record. */
  towardsGoal: { need: number; goal: string } | null;
}

export function buildProgress(p: FitProfile, goal: GoalCategory | null): BuildProgress {
  const info = goal ? GOALS[goal] : null;
  return {
    months: p.hasFile ? p.onTimeMonths : 0,
    towardsGoal:
      info && info.monthsNeeded > 0 ? { need: info.monthsNeeded, goal: info.noun } : null,
  };
}

export const HOW_IT_WORKS: Array<[string, string]> = [
  ["A licensed lender holds money for you", "It sits in a locked account in your name."],
  [
    "You pay a small amount each month",
    "Like a loan, but you're paying towards money that's already yours.",
  ],
  ["Each on-time payment goes to CRC", "Your report shows a growing record of on-time payments."],
  [
    "You get the money back at the end",
    "Minus the lender's fees. The card shows exactly what it costs.",
  ],
];
