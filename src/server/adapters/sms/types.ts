export interface SmsMessage {
  /** +234 number. */
  to: string;
  body: string;
}

export interface SmsAdapter {
  readonly provider: string;
  /** Sends a text. Sign-in codes are generated and checked by Supabase Auth, which calls us to send them. */
  send(message: SmsMessage): Promise<{ messageId: string }>;
}
