export interface SendCodeResult {
  /** Reference for checking the code later. The code itself never leaves the provider. */
  requestId: string;
  expiresAt: string;
}

export interface SmsAdapter {
  readonly provider: string;
  /** Sends a one-time sign-in code to a +234 number. */
  sendCode(phoneE164: string): Promise<SendCodeResult>;
  verifyCode(
    requestId: string,
    code: string,
  ): Promise<{ valid: boolean; reason?: "wrong_code" | "expired" | "unknown_request" }>;
}
