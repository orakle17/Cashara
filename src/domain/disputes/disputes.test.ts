import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { disputeConsentText, disputeConsentVersion } from "@/content/legal";
import { disputeLetter, type LetterInput } from "./letter";
import { isReasonFor, noteProblem, REASONS, reasonLabel } from "./reasons";
import { recordForLetter, recordTitle, type DisputedRecord } from "./record";
import {
  canWithdraw,
  DISPUTE_STEPS,
  isDisputeStatus,
  STATUS_TEXT,
  teamNextSteps,
  timeline,
  type DisputeEvent,
} from "./status";

describe("dispute steps", () => {
  it("match the database's allowed steps", () => {
    const sql = readFileSync("supabase/migrations/20261218000000_disputes.sql", "utf8");
    const body = sql.slice(
      sql.indexOf("function public.dispute_step_allowed"),
      sql.indexOf("$$;", sql.indexOf("function public.dispute_step_allowed")),
    );
    const pairs = [...body.matchAll(/\('(\w+)', '(\w+)'\)/g)].map((m) => [m[1], m[2]]);
    expect(pairs).toEqual(DISPUTE_STEPS.map(([a, b]) => [a, b]));
  });
  it("can be withdrawn only before going to CRC", () => {
    expect(canWithdraw("submitted")).toBe(true);
    expect(canWithdraw("preparing_letter")).toBe(true);
    expect(canWithdraw("sent_to_bureau")).toBe(false);
    expect(canWithdraw("resolved_corrected")).toBe(false);
    expect(canWithdraw("withdrawn")).toBe(false);
  });
  it("gives the team only forward steps, never withdrawing", () => {
    expect(teamNextSteps("submitted")).toEqual(["preparing_letter"]);
    expect(teamNextSteps("preparing_letter")).toEqual(["sent_to_bureau"]);
    expect(teamNextSteps("sent_to_bureau")).toEqual(["resolved_corrected", "resolved_unchanged"]);
    expect(teamNextSteps("resolved_unchanged")).toEqual([]);
    expect(teamNextSteps("withdrawn")).toEqual([]);
  });
  it("recognises statuses", () => {
    expect(isDisputeStatus("sent_to_bureau")).toBe(true);
    expect(isDisputeStatus("approved")).toBe(false);
  });
  it("never promise a correction", () => {
    for (const { label, explain } of Object.values(STATUS_TEXT)) {
      expect(`${label} ${explain}`).not.toMatch(/will be (removed|corrected|fixed)|guarantee/i);
    }
  });
});

describe("dispute timeline", () => {
  const at = (day: number) => `2026-12-${String(day).padStart(2, "0")}T09:00:00Z`;
  it("shows a new dispute as received, with the rest to come", () => {
    const steps = timeline("submitted", [{ status: "submitted", message: null, at: at(1) }]);
    expect(steps.map((s) => [s.label, s.state])).toEqual([
      ["Received", "current"],
      ["We're preparing your letter", "upcoming"],
      ["Sent to CRC", "upcoming"],
      ["Result from CRC", "upcoming"],
    ]);
    expect(steps[0]?.date).toBe("1 December 2026");
  });
  it("shows the team's messages on the step they came with", () => {
    const events: DisputeEvent[] = [
      { status: "submitted", message: null, at: at(1) },
      { status: "preparing_letter", message: "We're writing to CRC.", at: at(2) },
      { status: "sent_to_bureau", message: null, at: at(3) },
      { status: "resolved_corrected", message: "CRC removed it.", at: at(9) },
    ];
    const steps = timeline("resolved_corrected", events);
    expect(steps.map((s) => s.state)).toEqual(["done", "done", "done", "done"]);
    expect(steps[1]?.message).toBe("We're writing to CRC.");
    expect(steps[3]).toMatchObject({ label: "CRC corrected your report", date: "9 December 2026" });
  });
  it("shows a withdrawn dispute without steps it never reached", () => {
    const steps = timeline("withdrawn", [
      { status: "submitted", message: null, at: at(1) },
      { status: "withdrawn", message: null, at: at(2) },
    ]);
    expect(steps.map((s) => s.label)).toEqual(["Received", "You withdrew this dispute"]);
    expect(steps.map((s) => s.state)).toEqual(["done", "closed"]);
  });
  it("ends a dispute CRC kept as it was on a closed step, not a current one", () => {
    const steps = timeline("resolved_unchanged", [
      { status: "submitted", message: null, at: at(1) },
      { status: "preparing_letter", message: null, at: at(2) },
      { status: "sent_to_bureau", message: null, at: at(3) },
      { status: "resolved_unchanged", message: null, at: at(9) },
    ]);
    expect(steps.map((s) => s.state)).toEqual(["done", "done", "done", "closed"]);
    expect(steps.some((s) => s.state === "current")).toBe(false);
  });
});

describe("dispute reasons and notes", () => {
  it("offers fitting reasons for accounts and searches", () => {
    expect(isReasonFor("account", "wrong_balance")).toBe(true);
    expect(isReasonFor("search", "wrong_balance")).toBe(false);
    expect(isReasonFor("search", "not_mine")).toBe(true);
    expect(isReasonFor("account", "anything")).toBe(false);
    expect(reasonLabel("search", "not_mine")).toBe("I didn't apply for this");
    expect(REASONS.account).toHaveLength(5);
  });
  it("asks people to take long numbers out of their note", () => {
    expect(noteProblem("I never borrowed from them", "NIN")).toBeNull();
    expect(noteProblem("My NIN is 123 4567 8901", "NIN")).toMatch(/NIN/);
    expect(noteProblem("x".repeat(1001), "BVN")).toMatch(/1000/);
    expect(noteProblem("Paid ₦42,000 on 3 March", "BVN")).toBeNull();
  });
});

const account: DisputedRecord = {
  kind: "account",
  id: "a1",
  accountType: "personal_loan",
  lenderName: "Lender C (example)",
  originalAmount: 150000,
  openedOn: "2025-03-12",
};
const search: DisputedRecord = {
  kind: "search",
  id: "s1",
  lenderName: "Lender E (example)",
  enquiryDate: "2026-11-01",
};

describe("disputed records", () => {
  it("describe accounts and searches in plain words", () => {
    expect(recordTitle(account)).toEqual({
      title: "Personal loan · Lender C",
      sub: "₦150,000 borrowed, opened 12 March 2025",
    });
    expect(recordTitle(search)).toEqual({
      title: "Search by Lender E",
      sub: "On 1 November 2026",
    });
    expect(recordForLetter(search)).toBe(
      "A search of the credit report by Lender E (example) on 1 November 2026",
    );
  });
});

describe("dispute letter", () => {
  const input: LetterInput = {
    date: "18 December 2026",
    company: "[Company name]",
    fullName: "Example Person",
    idType: "nin",
    idLast4: "6789",
    consentDate: "17 December 2026",
    kind: "account",
    record: recordForLetter(account),
    reason: "not_mine",
    note: "I never borrowed from them",
  };
  it("fills every blank", () => {
    const letter = disputeLetter(input);
    expect(letter).not.toBeNull();
    expect(letter).not.toMatch(/\{\w+\}/);
    expect(letter).toContain("NIN ends in 6789");
    expect(letter).toContain("This account isn't mine");
    expect(letter).toContain('In their words: "I never borrowed from them"');
  });
  it("follows the identity number setting", () => {
    expect(disputeLetter({ ...input, idType: "bvn" })).toContain("BVN ends in 6789");
  });
  it("leaves out the note line when there is no note", () => {
    expect(disputeLetter({ ...input, note: null })).not.toContain("In their words");
  });
  it("names the shared report for people who didn't give an identity number", () => {
    const letter = disputeLetter({
      ...input,
      idType: null,
      idLast4: null,
      sharedReportDate: "1 December 2026",
    });
    expect(letter).toContain("self-enquiry report CRC gave them, dated 1 December 2026");
    expect(letter).not.toContain("ends in");
  });
  it("is never produced with something missing", () => {
    expect(disputeLetter({ ...input, fullName: null })).toBeNull();
    expect(disputeLetter({ ...input, fullName: "  " })).toBeNull();
    expect(disputeLetter({ ...input, idLast4: null })).toBeNull();
    expect(disputeLetter({ ...input, idType: null })).toBeNull();
    expect(disputeLetter({ ...input, record: "" })).toBeNull();
  });
  it("never contains a full identity number", () => {
    expect(disputeLetter(input)).not.toMatch(/\d{5,}/);
  });
});

describe("dispute consent wording", () => {
  it("names CRC, what is shared and the identity number in use", () => {
    expect(disputeConsentText("nin")).toMatch(/CRC/);
    expect(disputeConsentText("nin")).toMatch(/last 4 digits of my NIN/);
    expect(disputeConsentText("bvn")).toMatch(/BVN/);
    expect(() => disputeConsentText("nin", "nope")).toThrow();
  });
  it("has wording for people who shared their own report, without an identity number", () => {
    const text = disputeConsentText("bvn", disputeConsentVersion(false));
    expect(text).toMatch(/date of the CRC report I shared/);
    expect(text).not.toMatch(/BVN|NIN/);
    expect(disputeConsentVersion(true)).toBe("dispute-v0-draft");
  });
});
