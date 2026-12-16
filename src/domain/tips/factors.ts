/**
 * "What's shaping your score" on the Tips screen: each factor with a status and a plain
 * explanation. Describes the report; it is not a score of Cashara's own.
 */
import type { CreditReport } from "@/domain/credit";
import { accountView, lenderName, recentSearches } from "@/domain/report-view";
import { formatNaira, plural } from "@/lib/format";
import { MANY_SEARCHES, onTimeMonths } from "./rules";

export type FactorStatus = "needs_action" | "nearly_there" | "looking_good";

export const FACTOR_STATUS_LABELS: Record<FactorStatus, string> = {
  needs_action: "Needs action",
  nearly_there: "Nearly there",
  looking_good: "Looking good",
};

export type FactorId = "payments" | "records" | "length" | "searches" | "owed" | "unpaid";

export interface Factor {
  id: FactorId;
  name: string;
  value: string;
  status: FactorStatus;
  detail: string;
  link?: {
    label: string;
    target: "report-accounts" | "report-searches" | "build" | "tips";
    id?: string;
  };
}

/** Months between the oldest own account opening and the report date. */
function historyMonths(report: CreditReport): number {
  const opened = report.accounts
    .filter(
      (a) => a.detailsMatch.name && a.detailsMatch.address && a.detailsMatch.phone && a.openedOn,
    )
    .map((a) => new Date(a.openedOn).getTime());
  if (!opened.length) return 0;
  const from = new Date(Math.min(...opened));
  const to = new Date(report.pulledAt);
  return Math.max(
    0,
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth(),
  );
}

export function scoreFactors(report: CreditReport | null): Factor[] {
  if (!report || report.accounts.length === 0) {
    return [
      {
        id: "length",
        name: "Length of history",
        value: "No credit history yet",
        status: "needs_action",
        detail:
          "Lenders want to see how you've repaid before. Your record starts with your first loan, phone plan or credit builder.",
        link: { label: "See how a credit builder works", target: "build" },
      },
      {
        id: "searches",
        name: "Lender searches",
        value: report
          ? plural(recentSearches(report).length, "search", "searches") + " in 6 months"
          : "None",
        status: "looking_good",
        detail:
          "No lender has looked at your report recently. Checking your own report on Cashara never adds a search.",
      },
      {
        id: "unpaid",
        name: "Unpaid loans",
        value: "None",
        status: "looking_good",
        detail: "There are no unpaid or written-off loans on your report.",
      },
    ];
  }

  const views = report.accounts.map((a) => accountView(a, report.pulledAt));
  const own = report.accounts.filter((a, i) => !views[i]?.needsCheck);
  const lates = own.filter((a) => a.monthlyHistory.includes("late"));
  const toCheck = views.filter((v) => v.needsCheck);
  const unpaid = own.filter((a) => a.status === "in_default" || a.status === "written_off");
  const openOwn = own.filter((a) => a.status !== "closed");
  const owed = openOwn.reduce((sum, a) => sum + a.balance, 0);
  const searches = recentSearches(report).length;
  const months = historyMonths(report);
  const onTime = onTimeMonths(report);
  const firstLate = lates[0];

  return [
    {
      id: "payments",
      name: "Payment history",
      value: lates.length
        ? `${plural(
            lates.reduce((n, a) => n + a.monthlyHistory.filter((m) => m === "late").length, 0),
            "late payment",
          )} in the last 12 months`
        : onTime
          ? `${plural(onTime, "month")} on time`
          : "No payments yet",
      status: lates.length ? "needs_action" : onTime ? "looking_good" : "nearly_there",
      detail: firstLate
        ? `Your ${lenderName(firstLate.lenderName)} payment was late. Paying on time from now on is the best thing you can do.`
        : onTime
          ? "Every payment in the last 12 months was on time. That's the biggest thing lenders look at."
          : "No payments are recorded yet. On-time payments are the biggest thing lenders look at.",
      link: firstLate ? { label: "See this tip", target: "tips" } : undefined,
    },
    {
      id: "records",
      name: "Records to check",
      value: toCheck.length
        ? `${plural(toCheck.length, "record")} may not be yours`
        : "All look like yours",
      status: toCheck.length ? "needs_action" : "looking_good",
      detail: toCheck.length
        ? `The ${toCheck[0]!.title.toLowerCase()} with ${toCheck[0]!.lender} doesn't match your details. If you never took it, raise a dispute and we'll help.`
        : "Every account on your report matches your details.",
      link: toCheck.length
        ? { label: "Check this record", target: "report-accounts", id: toCheck[0]!.id }
        : undefined,
    },
    {
      id: "length",
      name: "Length of history",
      value: plural(months, "month"),
      status: months >= 12 ? "looking_good" : months >= 6 ? "nearly_there" : "needs_action",
      detail:
        months >= 12
          ? "You've had credit for over a year. A longer record helps lenders trust you."
          : "Many lenders look for at least 12 months of history. Keep your accounts open and paid on time.",
      link: months < 12 ? { label: "See how a credit builder works", target: "build" } : undefined,
    },
    {
      id: "searches",
      name: "Lender searches",
      value: `${plural(searches, "search", "searches")} in 6 months`,
      status: searches >= MANY_SEARCHES ? "needs_action" : "looking_good",
      detail:
        searches >= MANY_SEARCHES
          ? "Many searches close together can worry lenders. Try not to apply to several at once."
          : "Each time you apply for credit, the lender searches your report. A few searches are normal.",
      link: { label: "See your searches", target: "report-searches" },
    },
    {
      id: "owed",
      name: "Money you owe",
      value: openOwn.length
        ? `${formatNaira(owed)} on ${plural(openOwn.length, "account")}`
        : "Nothing",
      status: unpaid.length ? "needs_action" : "looking_good",
      detail: openOwn.length
        ? `You owe ${formatNaira(owed)} in total. Paying it down steadily helps your record.`
        : "You don't owe anything on your report right now.",
    },
    {
      id: "unpaid",
      name: "Unpaid loans",
      value: unpaid.length ? plural(unpaid.length, "unpaid loan") : "None",
      status: unpaid.length ? "needs_action" : "looking_good",
      detail: unpaid.length
        ? "A loan that hasn't been paid as agreed weighs on your record. Agreeing a way to repay can help."
        : "None of your loans has been left unpaid or written off. Keep it that way.",
    },
  ];
}
