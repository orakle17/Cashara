import { normalisePhone } from "@/lib/format";
import type { SmsAdapter, SmsMessage } from "./types";

export type SmsSink = (message: SmsMessage) => Promise<void>;

/**
 * SMS mock: nothing is sent. Messages go to a sink instead: the Example inbox table on
 * deployed test builds (so the sign-in code can be shown on screen), or memory in tests.
 */
export class MockSmsAdapter implements SmsAdapter {
  readonly provider = "mock";
  readonly sent: SmsMessage[] = [];

  constructor(private readonly sink?: SmsSink) {}

  async send(message: SmsMessage) {
    const to = normalisePhone(message.to);
    if (!to) throw new RangeError("That isn't a Nigerian mobile number.");
    const clean = { to, body: message.body };
    this.sent.push(clean);
    if (this.sink) await this.sink(clean);
    return { messageId: `mock-sms-${this.sent.length}` };
  }
}
