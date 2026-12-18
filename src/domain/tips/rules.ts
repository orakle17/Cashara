/**
 * Rules: plain code that finds the facts in a credit report (docs/SPEC.md → Tips engine).
 * No wording here: templates turn findings into tips.
 */
import type { CreditReport, ReportAccount } from "@/domain/credit";
import { en, type Messages } from "@/i18n/en";
import { lenderName, recentSearches, stripMonths } from "@/domain/report-view";
import { formatMonthYear } from "@/lib/format";
import { GOALS, type GoalCategory } from "./goals";

/** Version of the rules; stored with each tip set so changes can be traced. */
export const RULES_VERSION = "rules-v1";

/** Lender searches in 6 months at or above this count as "many". Adjustable. */
export const MANY_SEARCHES = 3;

/** On-time payments in a row the late-payment tip asks for. */
export const ON_TIME_MONTHS_AFTER_LATE = 3;

export type Finding =
  | { type: "account_unpaid"; accountId: string; lender: string; accountType: string }
  | {
      type: "record_mismatch";
      accountId: string;
      lender: string;
      accountType: string;
      fields: string;
    }
  | {
      type: "late_payment_12m";
      accountId: string;
      lender: string;
      lateCount: number;
      lastLateMonth: string;
      /** On-time months on this account since the last late one. */
      onTimeSince: number;
    }
  | { type: "no_credit_history" }
  | {
      type: "goal_needs_longer_record";
      goal: GoalCategory;
      goalNoun: string;
      monthsNeeded: number;
      monthsHave: number;
    }
  | { type: "many_searches_6m"; count: number };

export type FindingType = Finding["type"];

export interface RuleInput {
  /** null when the bureau has no file for this person. */
  report: CreditReport | null;
  goal: GoalCategory | null;
}

function mismatch(a: ReportAccount): Array<"name" | "address" | "phone"> {
  return (
    [
      a.detailsMatch.name ? null : "name",
      a.detailsMatch.address ? null : "address",
      a.detailsMatch.phone ? null : "phone",
    ] as const
  ).filter((f): f is "name" | "address" | "phone" => f !== null);
}

/** Months in the last 12 with an on-time payment and no late one, across this person's own accounts. */
export function onTimeMonths(report: CreditReport): number {
  let months = 0;
  for (let i = 0; i < 12; i++) {
    const own = report.accounts.filter((a) => mismatch(a).length === 0);
    const statuses = own.map((a) => a.monthlyHistory[i] ?? "none");
    if (statuses.includes("on_time") && !statuses.includes("late")) months++;
  }
  return months;
}

export function findFindings(
  { report, goal }: RuleInput,
  words: Messages["report"] = en.report,
  goalWords: Messages["goals"] = en.goals,
): Finding[] {
  const findings: Finding[] = [];
  const own = report ? report.accounts.filter((a) => mismatch(a).length === 0) : [];

  if (report) {
    for (const a of report.accounts) {
      const fields = mismatch(a).map((f) => words.fields[f]);
      const lender = lenderName(a.lenderName);
      const accountType = words.accountTypes[a.accountType].toLowerCase();
      if (fields.length) {
        findings.push({
          type: "record_mismatch",
          accountId: a.id,
          lender,
          accountType,
          fields: fields.join(` ${words.and} `),
        });
        continue;
      }
      if (a.status === "in_default" || a.status === "written_off") {
        findings.push({ type: "account_unpaid", accountId: a.id, lender, accountType });
      }
      const lateIndex = a.monthlyHistory.lastIndexOf("late");
      if (lateIndex >= 0) {
        const month = stripMonths(report.pulledAt)[lateIndex];
        findings.push({
          type: "late_payment_12m",
          accountId: a.id,
          lender,
          lateCount: a.monthlyHistory.filter((m) => m === "late").length,
          lastLateMonth: month ? formatMonthYear(month) : "",
          onTimeSince: a.monthlyHistory.slice(lateIndex + 1).filter((m) => m === "on_time").length,
        });
      }
    }
    const searches = recentSearches(report).length;
    if (searches >= MANY_SEARCHES) findings.push({ type: "many_searches_6m", count: searches });
  }

  if (!report || own.length === 0) findings.push({ type: "no_credit_history" });

  if (goal) {
    const info = GOALS[goal];
    const monthsHave = report ? onTimeMonths(report) : 0;
    if (info.monthsNeeded > 0 && monthsHave < info.monthsNeeded) {
      findings.push({
        type: "goal_needs_longer_record",
        goal,
        goalNoun: goalWords[goal].noun,
        monthsNeeded: info.monthsNeeded,
        monthsHave,
      });
    }
  }
  return findings;
}
