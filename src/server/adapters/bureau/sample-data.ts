/**
 * EXAMPLE credit files for the bureau mock. None of these people or lenders are real.
 * Three cases from docs/SPEC.md: a thin file, a mixed record like Amaka in the designs,
 * and no file at all.
 */
import { bandForScore, type CreditReport } from "@/domain/credit";

type SampleFile = Omit<CreditReport, "consentId" | "scoreBand"> | null;

const PULLED_AT = "2026-12-01T08:00:00.000Z";

const mixed: SampleFile = {
  bureau: "CRC",
  pulledAt: PULLED_AT,
  score: 612,
  scoreHistory: [
    { score: 571, recordedAt: "2026-07-01T08:00:00.000Z" },
    { score: 560, recordedAt: "2026-08-01T08:00:00.000Z" },
    { score: 578, recordedAt: "2026-09-01T08:00:00.000Z" },
    { score: 586, recordedAt: "2026-10-01T08:00:00.000Z" },
    { score: 594, recordedAt: "2026-11-01T08:00:00.000Z" },
    { score: 612, recordedAt: PULLED_AT },
  ],
  accounts: [
    {
      id: "acc-mixed-phone",
      accountType: "phone_financing",
      lenderName: "Lender A (example)",
      status: "open",
      balance: 42000,
      originalAmount: 120000,
      openedOn: "2026-04-01",
      closedOn: null,
      paymentsOnTime: 7,
      paymentsLate: 1,
      lastLateDate: "2026-08-25",
      // December 2025 to November 2026
      monthlyHistory: [
        "none",
        "none",
        "none",
        "none",
        "on_time",
        "on_time",
        "on_time",
        "on_time",
        "late",
        "on_time",
        "on_time",
        "on_time",
      ],
      detailsMatch: { name: true, address: true, phone: true },
    },
    {
      id: "acc-mixed-salary",
      accountType: "salary_advance",
      lenderName: "Bank B (example)",
      status: "closed",
      balance: 0,
      originalAmount: 80000,
      openedOn: "2025-11-15",
      closedOn: "2026-03-31",
      paymentsOnTime: 4,
      paymentsLate: 0,
      lastLateDate: null,
      monthlyHistory: [
        "on_time",
        "on_time",
        "on_time",
        "on_time",
        "none",
        "none",
        "none",
        "none",
        "none",
        "none",
        "none",
        "none",
      ],
      detailsMatch: { name: true, address: true, phone: true },
    },
    {
      // The record that doesn't look like hers: the address doesn't match.
      id: "acc-mixed-unknown",
      accountType: "personal_loan",
      lenderName: "Lender C (example)",
      status: "open",
      balance: 15000,
      originalAmount: 15000,
      openedOn: "2026-06-10",
      closedOn: null,
      paymentsOnTime: 0,
      paymentsLate: 0,
      lastLateDate: null,
      monthlyHistory: [
        "none",
        "none",
        "none",
        "none",
        "none",
        "none",
        "none",
        "none",
        "none",
        "none",
        "none",
        "none",
      ],
      detailsMatch: { name: true, address: false, phone: true },
    },
  ],
  enquiries: [
    {
      id: "enq-mixed-1",
      lenderName: "Lender D (example)",
      enquiryDate: "2026-09-02",
      purpose: "phone_plan_application",
    },
    {
      id: "enq-mixed-2",
      lenderName: "Bank B (example)",
      enquiryDate: "2026-11-18",
      purpose: "loan_application",
    },
  ],
};

const thin: SampleFile = {
  bureau: "CRC",
  pulledAt: PULLED_AT,
  score: 588,
  scoreHistory: [
    { score: 571, recordedAt: "2026-09-01T08:00:00.000Z" },
    { score: 579, recordedAt: "2026-10-01T08:00:00.000Z" },
    { score: 583, recordedAt: "2026-11-01T08:00:00.000Z" },
    { score: 588, recordedAt: PULLED_AT },
  ],
  accounts: [
    {
      id: "acc-thin-phone",
      accountType: "phone_financing",
      lenderName: "Lender E (example)",
      status: "open",
      balance: 45000,
      originalAmount: 90000,
      openedOn: "2026-06-01",
      closedOn: null,
      paymentsOnTime: 6,
      paymentsLate: 0,
      lastLateDate: null,
      monthlyHistory: [
        "none",
        "none",
        "none",
        "none",
        "none",
        "none",
        "on_time",
        "on_time",
        "on_time",
        "on_time",
        "on_time",
        "on_time",
      ],
      detailsMatch: { name: true, address: true, phone: true },
    },
  ],
  enquiries: [
    {
      id: "enq-thin-1",
      lenderName: "Lender E (example)",
      enquiryDate: "2026-05-25",
      purpose: "phone_plan_application",
    },
  ],
};

export const SAMPLE_FILES = {
  "sample-mixed": mixed,
  "sample-thin": thin,
  "sample-no-file": null,
} as const satisfies Record<string, SampleFile>;

export type SampleSubjectRef = keyof typeof SAMPLE_FILES;

export function isSampleSubject(ref: string): ref is SampleSubjectRef {
  return Object.prototype.hasOwnProperty.call(SAMPLE_FILES, ref);
}

export function sampleReport(ref: SampleSubjectRef, consentId: string): CreditReport | null {
  const file = SAMPLE_FILES[ref];
  if (!file) return null;
  return structuredClone({ ...file, scoreBand: bandForScore(file.score), consentId });
}
