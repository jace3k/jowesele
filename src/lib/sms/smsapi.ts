import type { SmsDriver } from "@/lib/notifications/types";

/**
 * Thin SMSAPI.pl REST client (https://www.smsapi.pl/docs).
 * Auth: OAuth bearer token. `test: true` sends with test=1 (validated, not delivered, not billed).
 */
export interface SmsApiOptions {
  token: string;
  senderName: string;
  test: boolean;
  /** Override for tests. */
  endpoint?: string;
}

interface SmsApiResponse {
  count?: number;
  list?: { id: string; points: number; status: string }[];
  error?: number;
  message?: string;
}

export function createSmsApiDriver(opts: SmsApiOptions): SmsDriver {
  const endpoint = opts.endpoint ?? "https://api.smsapi.pl/sms.do";
  return {
    name: "smsapi",
    async send(m) {
      const body = new URLSearchParams({
        to: m.to.replace(/^\+/, ""),
        message: m.text,
        from: opts.senderName,
        format: "json",
        encoding: "utf-8",
      });
      if (opts.test) body.set("test", "1");

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${opts.token}` },
        body,
        signal: AbortSignal.timeout(15_000),
      });
      const json = (await res.json()) as SmsApiResponse;
      if (!res.ok || json.error) {
        throw new Error(
          `SMSAPI error ${json.error ?? res.status}: ${json.message ?? res.statusText}`,
        );
      }
      return { providerMessageId: json.list?.[0]?.id ?? null };
    },
  };
}

const DIACRITICS: Record<string, string> = {
  ą: "a",
  ć: "c",
  ę: "e",
  ł: "l",
  ń: "n",
  ó: "o",
  ś: "s",
  ź: "z",
  ż: "z",
  Ą: "A",
  Ć: "C",
  Ę: "E",
  Ł: "L",
  Ń: "N",
  Ó: "O",
  Ś: "S",
  Ź: "Z",
  Ż: "Z",
};

/** GSM-7 friendly text: 160 chars/segment instead of 70 with Polish letters. */
export function stripPolishDiacritics(text: string): string {
  return text.replace(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, (c) => DIACRITICS[c] ?? c);
}
