import type { Message, MessagingAdapter } from "./types";

/** Messaging mock: keeps messages in memory so tests can read them. Nothing is sent. */
export class MockMessagingAdapter implements MessagingAdapter {
  readonly provider = "mock";
  readonly sent: Message[] = [];

  async send(message: Message) {
    this.sent.push(message);
    return { messageId: `mock-msg-${this.sent.length}` };
  }
}
