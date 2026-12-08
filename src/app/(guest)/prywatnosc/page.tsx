import { ExternalLink, Phone } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { GuestLink, GuestPage, guestCard } from "@/components/guest/guest-page";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { formatIsoDay } from "@/lib/dates";
import { env } from "@/lib/env";
import { formatPhone } from "@/lib/phone";
import { DATA_RETENTION_DAYS, dataPurgeDay } from "@/lib/privacy";

const t = pl.privacyPage;

export const metadata = { title: pl.nav.privacy };

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="font-display text-2xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

const list = "list-disc space-y-2 pl-5 marker:text-dwor-moss";

/**
 * RODO information notice (art. 13/14). Public: no guest session needed, so
 * it can be read before leaving any data. Facts that change per deployment
 * (couple, contacts, wedding date, active email/SMS providers) come from the
 * DB and env so the notice never lists a processor that isn't used.
 */
export default async function Page() {
  const settings = await db.query.settings.findFirst({
    columns: { coupleNames: true, weddingDate: true, contactPhones: true },
  });

  const couple = settings?.coupleNames ?? pl.home.coupleFallback;
  const weddingDate = settings?.weddingDate ?? env.WEDDING_DATE ?? null;
  const purgeDate = weddingDate
    ? formatIsoDay(dataPurgeDay(weddingDate))
    : null;
  const contacts = settings?.contactPhones ?? [];

  const r = t.recipients;
  const recipients = [
    r.venue,
    r.hotels,
    r.dj,
    r.hosting,
    env.EMAIL_DRIVER === "resend" ? r.email : null,
    env.SMS_DRIVER === "smsapi" ? r.sms : null,
    r.guests,
  ].filter((x) => x !== null);

  return (
    <GuestPage title={t.title} lead={t.lead}>
      {purgeDate && (
        <section aria-labelledby="w-skrocie" className={guestCard}>
          <h2
            id="w-skrocie"
            className="text-sm font-semibold tracking-[0.18em] text-dwor-moss uppercase"
          >
            {t.summaryTitle}
          </h2>
          <ul className={`${list} mt-3 text-lg`}>
            {t.summary(purgeDate).map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="space-y-8 text-lg leading-relaxed">
        <Section id="administrator" title={t.controller.title}>
          <p>{t.controller.body(couple)}</p>
          {contacts.length > 0 ? (
            <div>
              <p>{t.controller.contactLead}</p>
              <ul>
                {contacts.map((c) => (
                  <li key={c.phone}>
                    <GuestLink href={`tel:${c.phone}`}>
                      <Phone aria-hidden className="size-4 shrink-0" />
                      {t.controller.call(c.name, formatPhone(c.phone))}
                    </GuestLink>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p>{t.controller.contactFallback}</p>
          )}
        </Section>

        <Section id="dane" title={t.data.title}>
          <ul className={list}>
            {t.data.items.map((d) => (
              <li key={d.term}>
                <strong className="font-semibold">{d.term}</strong>: {d.desc}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="cele" title={t.purposes.title}>
          <ul className={list}>
            {t.purposes.items.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p>{t.purposes.voluntary}</p>
        </Section>

        <Section id="odbiorcy" title={r.title}>
          <ul className={list}>
            {recipients.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p>{r.noThirdParty}</p>
        </Section>

        <Section id="okres" title={t.retention.title}>
          <ul className={list}>
            {purgeDate && (
              <li>{t.retention.contact(purgeDate, DATA_RETENTION_DAYS)}</li>
            )}
            <li>{t.retention.names}</li>
            <li>{t.retention.keepsakes}</li>
            <li>{t.retention.backups}</li>
          </ul>
        </Section>

        <Section id="prawa" title={t.rights.title}>
          <p>{t.rights.lead}</p>
          <ul className={list}>
            {t.rights.items.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p>{t.rights.howTo}</p>
          <p>{t.rights.complaint}</p>
          <GuestLink href="https://uodo.gov.pl" external>
            {t.rights.uodoLink}
            <ExternalLink aria-hidden className="size-4 shrink-0" />
          </GuestLink>
        </Section>

        <Section id="ciasteczka" title={t.cookies.title}>
          <p>{t.cookies.body}</p>
        </Section>
      </div>

      <p className="text-sm text-dwor-ink/70">{t.updated}</p>

      {/* Visitors without access have no menu to get back with. */}
      <Link
        href="/"
        className="inline-flex min-h-11 items-center text-lg underline underline-offset-4"
      >
        {pl.nav.home}
      </Link>
    </GuestPage>
  );
}
