export interface Message {
  userId: string;
  /** In-app first; SMS and WhatsApp come later. */
  channel: "in_app" | "sms" | "whatsapp";
  title: string;
  body: string;
}

export interface MessagingAdapter {
  readonly provider: string;
  send(message: Message): Promise<{ messageId: string }>;
}
