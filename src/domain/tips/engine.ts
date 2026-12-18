/**
 * Turns findings into ordered tips with states and progress. Pure, so every case is tested.
 */
import { ON_TIME_MONTHS_AFTER_LATE, type Finding, type FindingType } from "./rules";
import { fill, TIP_TEMPLATES, type TipTemplate } from "./templates";

export type TipState = "to_do" | "in_progress" | "done";

export interface TipDraft {
  /** Stable across report refreshes: the finding type plus the account it's about. */
  key: string;
  findingType: FindingType;
  templateVersion: number;
  title: string;
  detail: string;
  state: TipState;
  progressCurrent: number | null;
  progressTarget: number | null;
}

/** Biggest impact first (docs/SPEC.md: "Tips are ordered by impact"). */
export const IMPACT_ORDER: FindingType[] = [
  "account_unpaid",
  "record_mismatch",
  "late_payment_12m",
  "no_credit_history",
  "goal_needs_longer_record",
  "many_searches_6m",
];

function values(f: Finding): Record<string, string | number> {
  switch (f.type) {
    case "account_unpaid":
      return { lender: f.lender, account_type: f.accountType };
    case "record_mismatch":
      return { lender: f.lender, account_type: f.accountType, fields: f.fields };
    case "late_payment_12m":
      return {
        lender: f.lender,
        months_needed: ON_TIME_MONTHS_AFTER_LATE,
        last_late_month: f.lastLateMonth,
      };
    case "no_credit_history":
      return {};
    case "goal_needs_longer_record":
      return { months_needed: f.monthsNeeded, months_have: f.monthsHave, goal: f.goalNoun };
    case "many_searches_6m":
      return { count: f.count };
  }
}

function keyOf(f: Finding): string {
  return "accountId" in f ? `${f.type}:${f.accountId}` : f.type;
}

function progress(f: Finding): Pick<TipDraft, "state" | "progressCurrent" | "progressTarget"> {
  if (f.type === "late_payment_12m") {
    const current = Math.min(f.onTimeSince, ON_TIME_MONTHS_AFTER_LATE);
    return {
      progressCurrent: current,
      progressTarget: ON_TIME_MONTHS_AFTER_LATE,
      state: current >= ON_TIME_MONTHS_AFTER_LATE ? "done" : current > 0 ? "in_progress" : "to_do",
    };
  }
  if (f.type === "goal_needs_longer_record") {
    return {
      progressCurrent: f.monthsHave,
      progressTarget: f.monthsNeeded,
      state: f.monthsHave > 0 ? "in_progress" : "to_do",
    };
  }
  return { state: "to_do", progressCurrent: null, progressTarget: null };
}

/**
 * Tips for these findings, biggest impact first. A tip from before whose finding has gone
 * (say, the late payment dropped off the report) is kept as done, so progress isn't lost.
 */
export function generateTips(
  findings: Finding[],
  previous: Array<
    Pick<TipDraft, "key" | "findingType" | "templateVersion" | "title" | "detail">
  > = [],
  templates: Record<FindingType, TipTemplate> = TIP_TEMPLATES,
): TipDraft[] {
  const tips: TipDraft[] = [];
  for (const f of findings) {
    const template = templates[f.type];
    const v = values(f);
    const title = fill(template.title, v);
    const detail = fill(template.detail, v);
    if (title === null || detail === null) continue; // never show a tip with a missing blank
    tips.push({
      key: keyOf(f),
      findingType: f.type,
      templateVersion: template.version,
      title,
      detail,
      ...progress(f),
    });
  }
  const current = new Set(tips.map((t) => t.key));
  for (const old of previous) {
    if (!current.has(old.key))
      tips.push({ ...old, state: "done", progressCurrent: null, progressTarget: null });
  }
  const rank = (t: TipDraft) =>
    (t.state === "done" ? 100 : 0) + IMPACT_ORDER.indexOf(t.findingType);
  return tips.sort((a, b) => rank(a) - rank(b));
}
