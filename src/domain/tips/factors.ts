/**
 * "What's shaping your score" on the Tips screen: each factor with a status and a plain
 * explanation. Describes the report; it is not a score of Cashara's own.
 */
import type { CreditReport } from "@/domain/credit";
import { accountView, lenderName, recentSearches } from "@/domain/report-view";
import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";
import { formatNaira } from "@/lib/format";
import { MANY_SEARCHES, onTimeMonths } from "./rules";

export type FactorStatus = "needs_action" | "nearly_there" | "looking_good";

export const FACTOR_STATUS_LABELS: Record<FactorStatus, string> = en.factors.statuses;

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

export function scoreFactors(
  report: CreditReport | null,
  m: Messages["factors"] = en.factors,
  words: Messages["report"] = en.report,
): Factor[] {
  const count = (n: number, one: string, many: string) => say(n === 1 ? one : many, { n });
  if (!report || report.accounts.length === 0) {
    const searches = report ? recentSearches(report).length : 0;
    return [
      {
        id: "length",
        name: m.names.length,
        value: m.noHistory,
        status: "needs_action",
        detail: m.noHistoryDetail,
        link: { label: m.seeBuilder, target: "build" },
      },
      {
        id: "searches",
        name: m.names.searches,
        value: report ? count(searches, m.searchesOne, m.searchesMany) : m.none,
        status: "looking_good",
        detail: m.noRecentSearches,
      },
      {
        id: "unpaid",
        name: m.names.unpaid,
        value: m.none,
        status: "looking_good",
        detail: m.noUnpaid,
      },
    ];
  }

  const views = report.accounts.map((a) => accountView(a, report.pulledAt, words));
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
  const lateCount = lates.reduce(
    (n, a) => n + a.monthlyHistory.filter((x) => x === "late").length,
    0,
  );

  return [
    {
      id: "payments",
      name: m.names.payments,
      value: lates.length
        ? count(lateCount, m.lateOne, m.lateMany)
        : onTime
          ? count(onTime, m.onTimeOne, m.onTimeMany)
          : m.noPaymentsYet,
      status: lates.length ? "needs_action" : onTime ? "looking_good" : "nearly_there",
      detail: firstLate
        ? say(m.lateDetail, { lender: lenderName(firstLate.lenderName) })
        : onTime
          ? m.onTimeDetail
          : m.noPaymentsDetail,
      link: firstLate ? { label: m.seeTip, target: "tips" } : undefined,
    },
    {
      id: "records",
      name: m.names.records,
      value: toCheck.length ? count(toCheck.length, m.recordsOne, m.recordsMany) : m.allYours,
      status: toCheck.length ? "needs_action" : "looking_good",
      detail: toCheck.length
        ? say(m.recordDetail, {
            kind: toCheck[0]!.title.toLowerCase(),
            lender: toCheck[0]!.lender,
          })
        : m.allYoursDetail,
      link: toCheck.length
        ? { label: m.checkRecord, target: "report-accounts", id: toCheck[0]!.id }
        : undefined,
    },
    {
      id: "length",
      name: m.names.length,
      value: count(months, m.monthsOne, m.monthsMany),
      status: months >= 12 ? "looking_good" : months >= 6 ? "nearly_there" : "needs_action",
      detail: months >= 12 ? m.longDetail : m.shortDetail,
      link: months < 12 ? { label: m.seeBuilder, target: "build" } : undefined,
    },
    {
      id: "searches",
      name: m.names.searches,
      value: count(searches, m.searchesOne, m.searchesMany),
      status: searches >= MANY_SEARCHES ? "needs_action" : "looking_good",
      detail: searches >= MANY_SEARCHES ? m.manySearchesDetail : m.fewSearchesDetail,
      link: { label: m.seeSearches, target: "report-searches" },
    },
    {
      id: "owed",
      name: m.names.owed,
      value: openOwn.length
        ? say(openOwn.length === 1 ? m.owedOne : m.owedMany, {
            amount: formatNaira(owed),
            n: openOwn.length,
          })
        : m.nothing,
      status: unpaid.length ? "needs_action" : "looking_good",
      detail: openOwn.length ? say(m.owedDetail, { amount: formatNaira(owed) }) : m.owedNothing,
    },
    {
      id: "unpaid",
      name: m.names.unpaid,
      value: unpaid.length ? count(unpaid.length, m.unpaidOne, m.unpaidMany) : m.none,
      status: unpaid.length ? "needs_action" : "looking_good",
      detail: unpaid.length ? m.unpaidDetail : m.noneUnpaidDetail,
    },
  ];
}
