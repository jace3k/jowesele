import { Resend } from "resend";
import type { EmailDriver } from "../types";

export function createResendDriver(apiKey: string, from: string): EmailDriver {
  const client = new Resend(apiKey);
  return {
    name: "resend",
    async send(m) {
      const { data, error } = await client.emails.send({
        from,
        to: m.to,
        subject: m.subject,
        html: m.html,
        text: m.text,
      });
      if (error) throw new Error(`Resend: ${error.name}: ${error.message}`);
      return { providerMessageId: data?.id ?? null };
    },
  };
}
