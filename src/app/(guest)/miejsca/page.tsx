import { MapPin, Navigation, Phone } from "lucide-react";
import { GuestLink, GuestPage, guestCard } from "@/components/guest/guest-page";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { formatDayMonth, formatTime, formatWeekday } from "@/lib/dates";
import { getCurrentInvitation } from "@/lib/invitation-access";
import {
  appleMapsHref,
  googleDirectionsHref,
  googleMapsHref,
} from "@/lib/maps";
import { formatPhone } from "@/lib/phone";

const t = pl.venuesPage;

export const metadata = { title: pl.nav.venues };

type Venue = {
  key: string;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  mapUrl: string | null;
  events: {
    id: string;
    name: string;
    startsAt: Date;
    description: string | null;
  }[];
};

/**
 * Where everything happens: events grouped by venue, with map and navigation
 * links. An invitation sees only its own events; anyone else sees all of them,
 * as on the public home page.
 */
export default async function Page() {
  const [invitation, events, settings] = await Promise.all([
    getCurrentInvitation(),
    db.query.events.findMany({
      columns: {
        id: true,
        name: true,
        startsAt: true,
        venueName: true,
        address: true,
        lat: true,
        lng: true,
        mapUrl: true,
        description: true,
      },
      orderBy: (e, { asc }) => [asc(e.startsAt), asc(e.sortOrder)],
    }),
    db.query.settings.findFirst({ columns: { contactPhones: true } }),
  ]);

  const invited = invitation && new Set(invitation.events.map((e) => e.id));
  const visible = invited ? events.filter((e) => invited.has(e.id)) : events;

  // Ceremony and reception usually differ; poprawiny often share a venue.
  const venues = new Map<string, Venue>();
  for (const e of visible) {
    const key = `${e.venueName.trim().toLowerCase()}|${e.address.trim().toLowerCase()}`;
    const venue = venues.get(key) ?? {
      key,
      name: e.venueName,
      address: e.address,
      lat: e.lat,
      lng: e.lng,
      mapUrl: e.mapUrl,
      events: [],
    };
    venue.lat ??= e.lat;
    venue.lng ??= e.lng;
    venue.mapUrl ||= e.mapUrl;
    venue.events.push(e);
    venues.set(key, venue);
  }

  const contacts = settings?.contactPhones ?? [];

  return (
    <GuestPage title={pl.nav.venues} lead={t.lead}>
      {venues.size === 0 && <p className="text-dwor-ink/80">{t.empty}</p>}

      <ul className="space-y-5">
        {[...venues.values()].map((v) => (
          <li key={v.key} className={guestCard}>
            <h2 className="font-display text-3xl leading-tight font-semibold">
              {v.name}
            </h2>
            <address className="mt-1 flex items-start gap-1.5 text-base text-dwor-ink/80 not-italic">
              <MapPin aria-hidden className="mt-1 size-4 shrink-0" />
              {v.address}
            </address>

            <ul className="mt-4 space-y-4 border-l-2 border-dwor-moss/40 pl-4">
              {v.events.map((e) => (
                <li key={e.id}>
                  <p className="text-sm font-semibold tracking-[0.18em] text-dwor-moss uppercase">
                    {formatWeekday(e.startsAt)}, {formatDayMonth(e.startsAt)} ·{" "}
                    <span className="tabular-nums">
                      {formatTime(e.startsAt)}
                    </span>
                  </p>
                  <h3 className="text-xl font-semibold">{e.name}</h3>
                  {e.description && (
                    <p className="mt-1 text-base whitespace-pre-line text-dwor-ink/80">
                      {e.description}
                    </p>
                  )}
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap gap-x-5 border-t border-dwor-gold/40 pt-2">
              <GuestLink href={googleDirectionsHref(v)} external>
                <Navigation aria-hidden className="size-4 shrink-0" />
                {t.navigate}
                <span className="sr-only">{t.mapsFor(v.name)}</span>
              </GuestLink>
              <GuestLink href={googleMapsHref(v)} external>
                {t.googleMaps}
                <span className="sr-only">{t.mapsFor(v.name)}</span>
              </GuestLink>
              <GuestLink href={appleMapsHref(v)} external>
                {t.appleMaps}
                <span className="sr-only">{t.mapsFor(v.name)}</span>
              </GuestLink>
            </div>
          </li>
        ))}
      </ul>

      {contacts.length > 0 && (
        <section className="space-y-1">
          <h2 className="font-display text-2xl font-semibold">{t.questions}</h2>
          <p className="text-dwor-ink/80">{t.questionsLead}</p>
          <ul>
            {contacts.map((c) => (
              <li key={c.phone}>
                <GuestLink href={`tel:${c.phone}`}>
                  <Phone aria-hidden className="size-4 shrink-0" />
                  {t.call(c.name, formatPhone(c.phone))}
                </GuestLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </GuestPage>
  );
}
