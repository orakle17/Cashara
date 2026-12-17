/** "Your report changed": what's different between two reports, in plain words. */
import { ACCOUNT_TYPE_LABELS, type CreditReport } from "@/domain/credit";
import { lenderName } from "@/domain/report-view";

export function reportChanges(before: CreditReport | null, after: CreditReport | null): string[] {
  if (!after) return [];
  if (!before) return ["Your first credit report from CRC is ready."];
  const changes: string[] = [];
  const diff = after.score - before.score;
  if (diff > 0) changes.push(`Your score went up ${diff} ${diff === 1 ? "point" : "points"}.`);
  if (diff < 0) changes.push(`Your score went down ${-diff} ${diff === -1 ? "point" : "points"}.`);
  const key = (a: CreditReport["accounts"][number]) =>
    `${a.lenderName}|${a.accountType}|${a.openedOn}`;
  const had = new Map(before.accounts.map((a) => [key(a), a]));
  for (const a of after.accounts) {
    const old = had.get(key(a));
    if (!old) {
      changes.push(
        `A new account was added: ${ACCOUNT_TYPE_LABELS[a.accountType]} with ${lenderName(a.lenderName)}.`,
      );
    } else {
      if (a.paymentsLate > old.paymentsLate) {
        changes.push(
          `A late payment was added to your ${ACCOUNT_TYPE_LABELS[a.accountType].toLowerCase()} with ${lenderName(a.lenderName)}.`,
        );
      }
      if (old.status !== "closed" && a.status === "closed") {
        changes.push(
          `Your ${ACCOUNT_TYPE_LABELS[a.accountType].toLowerCase()} with ${lenderName(a.lenderName)} is now closed.`,
        );
      }
    }
  }
  const now = new Set(after.accounts.map(key));
  for (const a of before.accounts) {
    if (!now.has(key(a))) {
      changes.push(
        `An account is no longer on your report: ${ACCOUNT_TYPE_LABELS[a.accountType]} with ${lenderName(a.lenderName)}.`,
      );
    }
  }
  const searched = new Set(before.enquiries.map((e) => `${e.lenderName}|${e.enquiryDate}`));
  for (const e of after.enquiries) {
    if (!searched.has(`${e.lenderName}|${e.enquiryDate}`))
      changes.push(`A new lender search: ${lenderName(e.lenderName)}.`);
  }
  return changes;
}

/** One notification for a new report: the first change as its title, the rest in the body. */
export function reportChangeNotice(changes: string[]): { title: string; body: string } | null {
  if (changes.length === 0) return null;
  if (changes.length === 1) return { title: "Your report changed", body: changes[0]! };
  return {
    title: "Your report changed",
    body: `${changes[0]} Plus ${changes.length - 1} more ${changes.length === 2 ? "change" : "changes"}.`,
  };
}
