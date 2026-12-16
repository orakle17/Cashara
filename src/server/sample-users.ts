import "server-only";
import type { ConsentRecord } from "@/server/consent";
import { getAdapters } from "@/server/adapters";
import type { BureauResult } from "@/server/adapters/bureau/types";
import type { SampleSubjectRef } from "@/server/adapters/bureau/sample-data";
import type { GoalCategory } from "@/domain/tips/goals";

/** EXAMPLE people for clicking through the app on the mocks. None of them are real. */
export interface SampleUser {
  slug: "amaka" | "tunde" | "ngozi";
  firstName: string;
  caseLabel: string;
  description: string;
  subjectRef: SampleSubjectRef;
  goal: GoalCategory | null;
}

export const SAMPLE_USERS: readonly SampleUser[] = [
  {
    slug: "amaka",
    firstName: "Amaka",
    caseLabel: "Mixed record",
    description: "One late payment and one loan that doesn't look like hers.",
    subjectRef: "sample-mixed",
    goal: "loans_rent",
  },
  {
    slug: "tunde",
    firstName: "Tunde",
    caseLabel: "Thin file",
    description: "One phone plan, always paid on time.",
    subjectRef: "sample-thin",
    goal: "cars",
  },
  {
    slug: "ngozi",
    firstName: "Ngozi",
    caseLabel: "No credit file",
    description: "No credit history yet, like most people starting out.",
    subjectRef: "sample-no-file",
    goal: null,
  },
];

export function findSampleUser(slug: string): SampleUser | undefined {
  return SAMPLE_USERS.find((u) => u.slug === slug);
}

/** An EXAMPLE consent so sample users go through the same consent check as real ones. */
function exampleConsent(user: SampleUser): ConsentRecord {
  return {
    id: `example-consent-${user.slug}`,
    type: "credit_report_pull",
    wordingVersion: "report-pull-v0-placeholder",
    grantedAt: "2026-12-01T07:00:00.000Z",
    withdrawnAt: null,
  };
}

export async function loadSampleReport(user: SampleUser): Promise<BureauResult> {
  return getAdapters().bureau.pullReport({
    subject: { sampleRef: user.subjectRef },
    consent: exampleConsent(user),
  });
}
