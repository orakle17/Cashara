import { applyLink } from "@/domain/offers/handoff";
import { assertConsent } from "@/server/consent";
import type { HandoffRequest, OffersAdapter } from "./types";

/**
 * Offers mock: checks the consent names the partner, then sends the person to the product's
 * apply link with the reference in it. The example products link to an example page inside
 * Cashara, so nobody leaves the app on a test build.
 */
export class MockOffersAdapter implements OffersAdapter {
  readonly provider = "mock";

  constructor(private readonly now: () => Date = () => new Date()) {}

  async handoffUrl({
    consent,
    partnerId,
    reference,
    applyUrlTemplate,
  }: HandoffRequest): Promise<string> {
    assertConsent(consent, "partner_referral", { now: this.now(), partnerId });
    return applyLink(applyUrlTemplate, reference);
  }
}
