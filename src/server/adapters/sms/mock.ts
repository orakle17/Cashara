import { normalisePhone } from "@/lib/format";
import type { SendCodeResult, SmsAdapter } from "./types";

/** The code the mock always "sends". Use it to sign in on test builds. EXAMPLE ONLY. */
export const MOCK_SMS_CODE = "123456";
const CODE_LIFETIME_MS = 10 * 60 * 1000;

/** SMS mock: no message is sent. The code is always 123456 and lasts 10 minutes. */
export class MockSmsAdapter implements SmsAdapter {
  readonly provider = "mock";
  private readonly requests = new Map<string, { expiresAt: number }>();
  private counter = 0;

  constructor(private readonly now: () => Date = () => new Date()) {}

  async sendCode(phoneE164: string): Promise<SendCodeResult> {
    if (!normalisePhone(phoneE164)) throw new RangeError("That isn't a Nigerian mobile number.");
    const requestId = `mock-sms-${++this.counter}`;
    const expiresAt = this.now().getTime() + CODE_LIFETIME_MS;
    this.requests.set(requestId, { expiresAt });
    return { requestId, expiresAt: new Date(expiresAt).toISOString() };
  }

  async verifyCode(requestId: string, code: string) {
    const request = this.requests.get(requestId);
    if (!request) return { valid: false, reason: "unknown_request" as const };
    if (this.now().getTime() > request.expiresAt)
      return { valid: false, reason: "expired" as const };
    if (code.trim() !== MOCK_SMS_CODE) return { valid: false, reason: "wrong_code" as const };
    this.requests.delete(requestId);
    return { valid: true };
  }
}
