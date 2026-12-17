import type { ConsentRecord } from "@/server/consent";

/**
 * Hand-offs to partners. Partners' products live in Cashara's database (edited in admin); this
 * adapter only deals with the partner itself: where to send the person, and what the partner
 * reports back. Nothing but a reference number leaves Cashara.
 */
export interface HandoffRequest {
  /** The person's one-tap consent naming this partner (type partner_referral). */
  consent: ConsentRecord & { partnerId?: string };
  partnerId: string;
  /** Cashara's reference for this hand-off, like CSH-1A2B3C4D5E. */
  reference: string;
  /** The product's apply link, with "{ref}" where the reference goes. */
  applyUrlTemplate: string;
}

export interface OffersAdapter {
  readonly provider: string;
  /** The address to send the person to. */
  handoffUrl(request: HandoffRequest): Promise<string>;
}
