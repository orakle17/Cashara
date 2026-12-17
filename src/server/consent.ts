/**
 * Consent checks. Cashara pulls a credit report, sends a dispute to CRC or sends a referral
 * only with a current consent of the right type (docs/SPEC.md, principle 2).
 */

import type { ConsentType } from "@/domain/privacy/consents";

export type { ConsentType };

export interface ConsentRecord {
  id: string;
  type: ConsentType;
  /** Version of the wording shown; the exact text is stored with the consent row. */
  wordingVersion: string;
  grantedAt: string;
  withdrawnAt: string | null;
  /** For partner referrals: the partner the user agreed to share with. */
  partnerId?: string;
}

export class ConsentError extends Error {
  constructor(
    message: string,
    readonly reason: "missing" | "wrong_type" | "withdrawn" | "not_yet_valid" | "wrong_partner",
  ) {
    super(message);
    this.name = "ConsentError";
  }
}

/** Throws a ConsentError unless the consent is current and of the expected type. */
export function assertConsent(
  consent: ConsentRecord | null | undefined,
  expected: ConsentType,
  options: { now?: Date; partnerId?: string } = {},
): asserts consent is ConsentRecord {
  const now = options.now ?? new Date();
  if (!consent || !consent.id) {
    throw new ConsentError("We need your permission before we can do this.", "missing");
  }
  if (consent.type !== expected) {
    throw new ConsentError("This permission doesn't cover what we're trying to do.", "wrong_type");
  }
  if (consent.withdrawnAt && new Date(consent.withdrawnAt) <= now) {
    throw new ConsentError("You withdrew this permission, so we've stopped.", "withdrawn");
  }
  if (new Date(consent.grantedAt) > now) {
    throw new ConsentError("This permission isn't active yet.", "not_yet_valid");
  }
  if (
    (expected === "partner_referral" || expected === "preapproval_check") &&
    consent.partnerId !== options.partnerId
  ) {
    throw new ConsentError("You haven't agreed to share with this partner.", "wrong_partner");
  }
}
