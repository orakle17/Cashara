export interface PaymentsAdapter {
  readonly provider: string;
  /** Starts a premium subscription. The licensed provider takes the payment, never Cashara. */
  startSubscription(request: {
    userId: string;
    planId: string;
  }): Promise<{ subscriptionId: string; checkoutUrl: string }>;
  cancelSubscription(subscriptionId: string): Promise<{ status: "cancelled" }>;
}
