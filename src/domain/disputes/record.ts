/** How a disputed record is described on the dispute screens and in the letter to CRC. */
import { ACCOUNT_TYPE_LABELS, type AccountType } from "@/domain/credit";
import { lenderName } from "@/domain/report-view";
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
export function recordTitle(r: DisputedRecord): { title: string; sub: string } {
  if (r.kind === "account") {
    return {
      title: `${ACCOUNT_TYPE_LABELS[r.accountType]} · ${lenderName(r.lenderName)}`,
      sub: `${formatNaira(r.originalAmount)} borrowed${r.openedOn ? `, opened ${formatDate(r.openedOn)}` : ""}`,
    };
  }
  return {
    title: `Search by ${lenderName(r.lenderName)}`,
    sub: `On ${formatDate(r.enquiryDate)}`,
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
