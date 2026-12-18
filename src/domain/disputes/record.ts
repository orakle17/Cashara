/** How a disputed record is described on the dispute screens and in the letter to CRC. */
import { ACCOUNT_TYPE_LABELS, type AccountType } from "@/domain/credit";
import { lenderName } from "@/domain/report-view";
import { say } from "@/i18n";
import { en, type Messages } from "@/i18n/en";
import { formatDate, formatNaira } from "@/lib/format";

export type DisputedRecord =
  | {
      kind: "account";
      id: string;
      accountType: AccountType;
      lenderName: string;
      originalAmount: number;
      openedOn: string | null;
    }
  | { kind: "search"; id: string; lenderName: string; enquiryDate: string };

/** "Personal loan · Lender C" and "₦150,000 borrowed". */
export function recordTitle(
  r: DisputedRecord,
  m: Messages["disputes"] = en.disputes,
  words: Messages["report"] = en.report,
): { title: string; sub: string } {
  if (r.kind === "account") {
    return {
      title: say(m.recordAccount, {
        type: words.accountTypes[r.accountType],
        lender: lenderName(r.lenderName),
      }),
      sub:
        say(m.borrowed, { amount: formatNaira(r.originalAmount) }) +
        (r.openedOn ? say(m.opened, { date: formatDate(r.openedOn) }) : ""),
    };
  }
  return {
    title: say(m.searchBy, { lender: lenderName(r.lenderName) }),
    sub: say(m.searchOn, { date: formatDate(r.enquiryDate) }),
  };
}

/** One line for the letter to CRC, with the lender's name as CRC has it. */
export function recordForLetter(r: DisputedRecord): string {
  if (r.kind === "account") {
    const opened = r.openedOn ? `, opened ${formatDate(r.openedOn)}` : "";
    return `${ACCOUNT_TYPE_LABELS[r.accountType]} with ${r.lenderName}, ${formatNaira(r.originalAmount)} borrowed${opened}`;
  }
  return `A search of the credit report by ${r.lenderName} on ${formatDate(r.enquiryDate)}`;
}
