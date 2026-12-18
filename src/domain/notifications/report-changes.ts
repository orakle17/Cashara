/** "Your report changed": what's different between two reports, in plain words. */
import type { CreditReport } from "@/domain/credit";
import { lenderName } from "@/domain/report-view";
import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";

type Words = Messages["notifications"];

export function reportChanges(
  before: CreditReport | null,
  after: CreditReport | null,
  m: Words = en.notifications,
  types: Messages["report"]["accountTypes"] = en.report.accountTypes,
): string[] {
  if (!after) return [];
  if (!before) return [m.first];
  const changes: string[] = [];
  const diff = after.score - before.score;
  if (diff > 0) changes.push(say(diff === 1 ? m.upOne : m.upMany, { n: diff }));
  if (diff < 0) changes.push(say(diff === -1 ? m.downOne : m.downMany, { n: -diff }));
  const key = (a: CreditReport["accounts"][number]) =>
    `${a.lenderName}|${a.accountType}|${a.openedOn}`;
  const had = new Map(before.accounts.map((a) => [key(a), a]));
  const v = (a: CreditReport["accounts"][number], lower = false) => ({
    type: lower ? types[a.accountType].toLowerCase() : types[a.accountType],
    lender: lenderName(a.lenderName),
  });
  for (const a of after.accounts) {
    const old = had.get(key(a));
    if (!old) {
      changes.push(say(m.newAccount, v(a)));
    } else {
      if (a.paymentsLate > old.paymentsLate) changes.push(say(m.lateAdded, v(a, true)));
      if (old.status !== "closed" && a.status === "closed") changes.push(say(m.closed, v(a, true)));
    }
  }
  const now = new Set(after.accounts.map(key));
  for (const a of before.accounts) {
    if (!now.has(key(a))) changes.push(say(m.gone, v(a)));
  }
  const searched = new Set(before.enquiries.map((e) => `${e.lenderName}|${e.enquiryDate}`));
  for (const e of after.enquiries) {
    if (!searched.has(`${e.lenderName}|${e.enquiryDate}`))
      changes.push(say(m.newSearch, { lender: lenderName(e.lenderName) }));
  }
  return changes;
}

/** One notification for a new report: the first change as its title, the rest in the body. */
export function reportChangeNotice(
  changes: string[],
  m: Words = en.notifications,
): { title: string; body: string } | null {
  if (changes.length === 0) return null;
  if (changes.length === 1) return { title: m.changed, body: changes[0]! };
  return {
    title: m.changed,
    body: say(changes.length === 2 ? m.plusOne : m.plusMany, {
      first: changes[0]!,
      n: changes.length - 1,
    }),
  };
}
