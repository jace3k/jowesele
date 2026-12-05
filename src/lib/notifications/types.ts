export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface SmsMessage {
  /** E.164 */
  to: string;
  text: string;
}

export interface SendResult {
  providerMessageId: string | null;
}

export interface EmailDriver {
  readonly name: string;
  send(message: EmailMessage): Promise<SendResult>;
}

export interface SmsDriver {
  readonly name: string;
  send(message: SmsMessage): Promise<SendResult>;
}
