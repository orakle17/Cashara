/** The Build tab: what to say to each person about starting or growing their record. */
import type { FitProfile } from "@/domain/offers/eligibility";
import { GOALS, type GoalCategory } from "@/domain/tips/goals";
import { en, type Messages } from "@/i18n/en";

export interface BuildHeading {
  title: string;
  intro: string;
}

export function buildHeading(p: FitProfile, m: Messages["build"] = en.build): BuildHeading {
  if (!p.hasFile) return { title: m.startTitle, intro: m.startIntro };
  if (p.late12m > 0 || p.unpaidAccounts > 0)
    return { title: m.rebuildTitle, intro: m.rebuildIntro };
  return { title: m.longerTitle, intro: m.longerIntro };
}

export interface BuildProgress {
  months: number;
  /** "5 of 12 months for a car loan", when the goal needs a record. */
  towardsGoal: { need: number; goal: string } | null;
}

export function buildProgress(
  p: FitProfile,
  goal: GoalCategory | null,
  goals: Messages["goals"] = en.goals,
): BuildProgress {
  const info = goal ? GOALS[goal] : null;
  return {
    months: p.hasFile ? p.onTimeMonths : 0,
    towardsGoal:
      goal && info && info.monthsNeeded > 0
        ? { need: info.monthsNeeded, goal: goals[goal].noun }
        : null,
  };
}

export const HOW_IT_WORKS = en.build.steps as Array<[string, string]>;
