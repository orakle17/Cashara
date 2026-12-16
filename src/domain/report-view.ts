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
import {
  ACCOUNT_TYPE_LABELS,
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

function mismatchedFields(a: ReportAccount): string[] {
  const fields: string[] = [];
  if (!a.detailsMatch.name) fields.push("name");
  if (!a.detailsMatch.address) fields.push("address");
  if (!a.detailsMatch.phone) fields.push("phone number");
  return fields;
}

function joinWords(words: string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

const STATUS_LABELS: Record<ReportAccount["status"], string> = {
  open: "Open",
  closed: "Closed",
  in_default: "Not paid as agreed",
  written_off: "Written off",
};

export function accountView(a: ReportAccount, pulledAt: string): AccountView {
  const title = ACCOUNT_TYPE_LABELS[a.accountType];
  const lender = lenderName(a.lenderName);
  const mismatch = mismatchedFields(a);
  const needsCheck = mismatch.length > 0;
  const months = stripMonths(pulledAt).map((date, i) => ({
    status: a.monthlyHistory[i] ?? "none",
    label: formatMonthYear(date),
  }));
  const onTime = months.filter((m) => m.status === "on_time").length;
  const lateInStrip = months.filter((m) => m.status === "late").length;
  const stripLabel =
    onTime + lateInStrip === 0
      ? "No payments recorded in the last 12 months"
      : `${onTime} on time and ${lateInStrip} late in the last 12 months`;

  let note = "No payments";
  let tone: Tone = "neutral";
  if (a.paymentsLate > 0) {
    note = a.lastLateDate
      ? `${a.paymentsLate} late (${formatMonth(a.lastLateDate).slice(0, 3)})`
      : `${a.paymentsLate} late`;
    tone = "late";
  } else if (a.paymentsOnTime > 0) {
    note = "All on time";
    tone = "good";
  }

  const paid = a.paymentsOnTime + a.paymentsLate;
  const facts: AccountView["facts"] = [];
  if (a.openedOn) facts.push({ label: "Opened", value: formatMonthYear(a.openedOn) });
  facts.push({ label: "Borrowed", value: formatNaira(a.originalAmount) });
  facts.push({
    label: "On time",
    value: paid ? `${a.paymentsOnTime} of ${paid}` : "None recorded",
  });
  if (needsCheck)
    facts.push({
      label: "Doesn't match",
      value: joinWords(mismatch).replace(/^./, (c) => c.toUpperCase()),
    });
  else if (a.paymentsLate > 0 && a.lastLateDate)
    facts.push({ label: "Last late", value: formatMonthYear(a.lastLateDate) });
  else if (a.status === "closed" && a.closedOn)
    facts.push({ label: "Closed", value: formatMonthYear(a.closedOn) });
  else facts.push({ label: "Left to pay", value: formatNaira(a.balance) });

  const kind = title.toLowerCase();
  let detail: string;
  if (needsCheck) {
    detail = `The ${joinWords(mismatch)} on this ${kind} ${mismatch.length > 1 ? "don't" : "doesn't"} match yours. If you never took it, it may belong to someone else, and you can ask CRC to check it.`;
  } else if (a.status === "in_default" || a.status === "written_off") {
    detail = `This ${kind} hasn't been paid as agreed. Talking to ${lender} about a way to repay can help: settled accounts look better than unpaid ones.`;
  } else if (a.paymentsLate > 0) {
    detail = `${a.paymentsLate === 1 ? "One payment was" : `${a.paymentsLate} payments were`} late${a.lastLateDate ? `, most recently in ${formatMonthYear(a.lastLateDate)}` : ""}. Recent late payments affect your score the most, so paying on time from now on helps.`;
  } else if (a.status === "closed" && a.balance === 0 && a.paymentsOnTime > 0) {
    detail =
      "Paid back in full and on time. This stays on your record and shows lenders you repay.";
  } else if (a.paymentsOnTime > 0) {
    detail = "Every payment so far has been on time. That's the biggest thing lenders look at.";
  } else {
    detail = "No payments are recorded on this account yet.";
  }

  return {
    id: a.id,
    initials: initials(a.lenderName),
    title,
    lender,
    sub: `${lender} · ${needsCheck ? "Check this" : STATUS_LABELS[a.status]}`,
    amount: formatNaira(a.balance),
    amountLabel:
      a.status === "closed" && a.balance === 0
        ? "paid in full"
        : `of ${formatNaira(a.originalAmount)}`,
    months,
    stripLabel,
    note,
    tone,
    facts,
    detail,
    needsCheck,
  };
}

const PURPOSES: Record<EnquiryPurpose, { label: string; noun: string }> = {
  loan_application: { label: "Loan application", noun: "a loan" },
  phone_plan_application: { label: "Phone plan application", noun: "a phone payment plan" },
  credit_card_application: { label: "Credit card application", noun: "a credit card" },
  other: { label: "Credit application", noun: "credit" },
};

export function searchView(e: ReportEnquiry): SearchView {
  const purpose = PURPOSES[e.purpose] ?? PURPOSES.other;
  const lender = lenderName(e.lenderName);
  return {
    id: e.id,
    initials: initials(e.lenderName),
    lender,
    when: `${formatDate(e.enquiryDate)} · ${purpose.label}`,
    detail: `${lender} looked at your report when you applied for ${purpose.noun}. It stays on your report for a while. Checking your own report on Cashara never adds a search.`,
  };
}

/** Searches in the six months before the pull. */
export function recentSearches(report: CreditReport): ReportEnquiry[] {
  const since = new Date(report.pulledAt);
  since.setMonth(since.getMonth() - 6);
  return report.enquiries.filter((e) => new Date(e.enquiryDate) >= since);
}

/** "Latest on your report" on Home: records to check first, then the newest events. Up to 3. */
export function homeFeed(report: CreditReport, limit = 3): FeedItem[] {
  const months = stripMonths(report.pulledAt);
  const checks: FeedItem[] = [];
  const dated: Array<FeedItem & { at: number }> = [];

  for (const a of report.accounts) {
    const view = accountView(a, report.pulledAt);
    if (view.needsCheck) {
      checks.push({
        key: `check-${a.id}`,
        initials: view.initials,
        title: "A record to check",
        sub: `${view.title} · ${view.lender}`,
        status: "Check",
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
      title: `${view.title} payment`,
      sub: `${view.lender} · ${formatMonthYear(month)}`,
      status: status === "late" ? "Late" : "On time",
      tone: status === "late" ? "late" : "good",
      target: { tab: "accounts", id: a.id },
      at: month.getTime(),
    });
  }
  for (const e of recentSearches(report)) {
    dated.push({
      key: `search-${e.id}`,
      initials: initials(e.lenderName),
      title: "Lender search",
      sub: `${lenderName(e.lenderName)} · ${formatDayMonth(e.enquiryDate)}`,
      status: "Search",
      tone: "neutral",
      target: { tab: "searches", id: e.id },
      at: new Date(e.enquiryDate).getTime(),
    });
  }
  dated.sort((x, y) => y.at - x.at);
  const events: FeedItem[] = dated.map((d) => ({
    key: d.key,
    initials: d.initials,
    title: d.title,
    sub: d.sub,
    status: d.status,
    tone: d.tone,
    target: d.target,
  }));
  return [...checks, ...events].slice(0, limit);
}
