import type { EmailDriver, SmsDriver } from "../types";

/** Development drivers: log instead of sending, so nothing goes out by accident. */
export const consoleEmailDriver: EmailDriver = {
  name: "console",
  async send(m) {
    console.info(
      `[email:console] to=${m.to} subject="${m.subject}"\n${m.text}`,
    );
    return { providerMessageId: null };
  },
};

export const consoleSmsDriver: SmsDriver = {
  name: "console",
  async send(m) {
    console.info(
      `[sms:console] to=${m.to} (${m.text.length} chars)\n${m.text}`,
    );
    return { providerMessageId: null };
  },
};
