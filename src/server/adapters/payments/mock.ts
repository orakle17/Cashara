import type { PaymentsAdapter } from "./types";

/** Payments mock: no money moves. Checkout goes to an in-app example page. */
export class MockPaymentsAdapter implements PaymentsAdapter {
  readonly provider = "mock";
  private counter = 0;

  async startSubscription({ planId }: { userId: string; planId: string }) {
    const subscriptionId = `mock-sub-${++this.counter}`;
    return {
      subscriptionId,
      checkoutUrl: `/example-checkout?plan=${encodeURIComponent(planId)}&sub=${subscriptionId}`,
    };
  }

  async cancelSubscription() {
    return { status: "cancelled" as const };
  }
}
