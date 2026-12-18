/**
 * Turns a credit report into what the Home and Report screens show, in plain words.
 * Pure functions, so every screen's text can be tested for all three sample people.
 * These describe the report; tips and judgements come from the tips engine (Milestone 4).
 */
import {
  formatDate,
  formatDayMonth,
  formatMonth,
  formatMonthYear,
  formatNaira,
} from "@/lib/format";
import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";
import {
  type CreditReport,
  type EnquiryPurpose,
  type MonthStatus,
  type ReportAccount,
  type ReportEnquiry,
} from "./credit";

export type Tone = "good" | "late" | "check" | "neutral";

export interface AccountView {
  id: string;
  initials: string;
  title: string;
  lender: string;
  sub: string;
  amount: string;
  amountLabel: string;
  months: Array<{ status: MonthStatus; label: string }>;
  stripLabel: string;
  note: string;
  tone: Tone;
  facts: Array<{ label: string; value: string }>;
  detail: string;
  needsCheck: boolean;
}

export interface SearchView {
  id: string;
  initials: string;
  lender: string;
  when: string;
  detail: string;
}

export interface FeedItem {
  key: string;
  initials: string;
  title: string;
  sub: string;
  status: string;
  tone: Tone;
  target: { tab: "accounts" | "searches"; id: string };
}

/** "Lender A (example)" → "Lender A". */
export function lenderName(name: string): string {
  return name.replace(/\s*\(example\)\s*$/i, "").trim();
}

/** Avatar letters: "Lender A (example)" → "LA", "Bank B" → "BB". */
export function initials(name: string): string {
  const words = lenderName(name).split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/** The 12 months the payment strip covers, oldest first, ending the month before the pull. */
export function stripMonths(pulledAt: string): Date[] {
  const pulled = new Date(pulledAt);
  return Array.from(
    { length: 12 },
    (_, i) => new Date(Date.UTC(pulled.getUTCFullYear(), pulled.getUTCMonth() - 12 + i, 15)),
  );
}

type ReportWords = Messages["report"];

function mismatchedFields(a: ReportAccount, m: ReportWords): string[] {
  const fields: string[] = [];
  if (!a.detailsMatch.name) fields.push(m.fields.name);
  if (!a.detailsMatch.address) fields.push(m.fields.address);
  if (!a.detailsMatch.phone) fields.push(m.fields.phone);
  return fields;
}

function joinWords(words: string[], and: string): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} ${and} ${words.at(-1)}`;
}

export function accountView(
  a: ReportAccount,
  pulledAt: string,
  m: ReportWords = en.report,
): AccountView {
  const title = m.accountTypes[a.accountType];
  const lender = lenderName(a.lenderName);
  const mismatch = mismatchedFields(a, m);
  const needsCheck = mismatch.length > 0;
  const months = stripMonths(pulledAt).map((date, i) => ({
    status: a.monthlyHistory[i] ?? "none",
    label: formatMonthYear(date),
  }));
  const onTime = months.filter((x) => x.status === "on_time").length;
  const lateInStrip = months.filter((x) => x.status === "late").length;
  const stripLabel =
    onTime + lateInStrip === 0
      ? m.noPaymentsStrip
      : say(m.strip, { on_time: onTime, late: lateInStrip });

  let note = m.noPayments;
  let tone: Tone = "neutral";
  if (a.paymentsLate > 0) {
    note = a.lastLateDate
      ? say(m.lateWithMonth, {
          n: a.paymentsLate,
          month: formatMonth(a.lastLateDate).slice(0, 3),
        })
      : say(m.late, { n: a.paymentsLate });
    tone = "late";
  } else if (a.paymentsOnTime > 0) {
    note = m.allOnTime;
    tone = "good";
  }

  const paid = a.paymentsOnTime + a.paymentsLate;
  const f = m.facts;
  const facts: AccountView["facts"] = [];
  if (a.openedOn) facts.push({ label: f.opened, value: formatMonthYear(a.openedOn) });
  facts.push({ label: f.borrowed, value: formatNaira(a.originalAmount) });
  facts.push({
    label: f.onTime,
    value: paid ? say(f.onTimeValue, { n: a.paymentsOnTime, total: paid }) : f.noneRecorded,
  });
  if (needsCheck)
    facts.push({
      label: f.mismatch,
      value: joinWords(mismatch, m.and).replace(/^./, (c) => c.toUpperCase()),
    });
  else if (a.paymentsLate > 0 && a.lastLateDate)
    facts.push({ label: f.lastLate, value: formatMonthYear(a.lastLateDate) });
  else if (a.status === "closed" && a.closedOn)
    facts.push({ label: f.closed, value: formatMonthYear(a.closedOn) });
  else facts.push({ label: f.leftToPay, value: formatNaira(a.balance) });

  const kind = title.toLowerCase();
  const d = m.detail;
  let detail: string;
  if (needsCheck) {
    detail = say(mismatch.length > 1 ? d.mismatchMany : d.mismatchOne, {
      fields: joinWords(mismatch, m.and),
      kind,
    });
  } else if (a.status === "in_default" || a.status === "written_off") {
    detail = say(d.unpaid, { kind, lender });
  } else if (a.paymentsLate > 0) {
    detail =
      (a.paymentsLate === 1 ? d.lateOne : say(d.lateMany, { n: a.paymentsLate })) +
      (a.lastLateDate ? say(d.lateWhen, { month: formatMonthYear(a.lastLateDate) }) : "") +
      d.lateEnd;
  } else if (a.status === "closed" && a.balance === 0 && a.paymentsOnTime > 0) {
    detail = d.paidOff;
  } else if (a.paymentsOnTime > 0) {
    detail = d.allOnTime;
  } else {
    detail = d.none;
  }

  return {
    id: a.id,
    initials: initials(a.lenderName),
    title,
    lender,
    sub: `${lender} · ${needsCheck ? m.checkThis : m.statuses[a.status]}`,
    amount: formatNaira(a.balance),
    amountLabel:
      a.status === "closed" && a.balance === 0
        ? m.paidInFull
        : say(m.ofAmount, { amount: formatNaira(a.originalAmount) }),
    months,
    stripLabel,
    note,
    tone,
    facts,
    detail,
    needsCheck,
  };
}

export function searchView(e: ReportEnquiry, m: ReportWords = en.report): SearchView {
  const purpose = m.purposes[e.purpose as EnquiryPurpose] ?? m.purposes.other;
  const lender = lenderName(e.lenderName);
  return {
    id: e.id,
    initials: initials(e.lenderName),
    lender,
    when: `${formatDate(e.enquiryDate)} · ${purpose.label}`,
    detail: say(m.searchDetail, { lender, purpose: purpose.noun }),
  };
}

/** Searches in the six months before the pull. */
export function recentSearches(report: CreditReport): ReportEnquiry[] {
  const since = new Date(report.pulledAt);
  since.setMonth(since.getMonth() - 6);
  return report.enquiries.filter((e) => new Date(e.enquiryDate) >= since);
}

/** "Latest on your report" on Home: records to check first, then the newest events. Up to 3. */
export function homeFeed(report: CreditReport, limit = 3, m: ReportWords = en.report): FeedItem[] {
  const months = stripMonths(report.pulledAt);
  const checks: FeedItem[] = [];
  const dated: Array<FeedItem & { at: number }> = [];

  for (const a of report.accounts) {
    const view = accountView(a, report.pulledAt, m);
    if (view.needsCheck) {
      checks.push({
        key: `check-${a.id}`,
        initials: view.initials,
        title: m.feed.toCheck,
        sub: `${view.title} · ${view.lender}`,
        status: m.feed.check,
        tone: "check",
        target: { tab: "accounts", id: a.id },
      });
      continue;
    }
    const last = [...a.monthlyHistory.entries()].reverse().find(([, s]) => s !== "none");
    if (!last || a.status === "closed") continue;
    const [index, status] = last;
    const month = months[index];
    if (!month) continue;
    dated.push({
      key: `pay-${a.id}`,
      initials: view.initials,
      title: say(m.feed.payment, { type: view.title }),
      sub: `${view.lender} · ${formatMonthYear(month)}`,
      status: status === "late" ? m.feed.late : m.feed.onTime,
      tone: status === "late" ? "late" : "good",
      target: { tab: "accounts", id: a.id },
      at: month.getTime(),
    });
  }
  for (const e of recentSearches(report)) {
    dated.push({
      key: `search-${e.id}`,
      initials: initials(e.lenderName),
      title: m.feed.search,
      sub: `${lenderName(e.lenderName)} · ${formatDayMonth(e.enquiryDate)}`,
      status: m.feed.searchStatus,
      tone: "neutral",
      target: { tab: "searches", id: e.id },
      at: new Date(e.enquiryDate).getTime(),
    });
  }
  dated.sort((x, y) => y.at - x.at);
  const events: FeedItem[] = dated.map((x) => ({
    key: x.key,
    initials: x.initials,
    title: x.title,
    sub: x.sub,
    status: x.status,
    tone: x.tone,
    target: x.target,
  }));
  return [...checks, ...events].slice(0, limit);
}
