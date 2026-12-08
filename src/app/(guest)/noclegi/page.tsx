import { BedDouble, ExternalLink, MapPin, Phone } from "lucide-react";
import { GuestLink, GuestPage, guestCard } from "@/components/guest/guest-page";
import { pl } from "@/content/pl";
import { db } from "@/db";
import { cn } from "cn";
import { describeNights } from "@/lib/accommodation-nights";
import { requireInfoAccess } from "@/lib/guest-access";
import { getCurrentInvitation } from "@/lib/invitation-access";
import { googleMapsHref } from "@/lib/maps";
import { formatPhone, normalizePhone } from "@/lib/phone";

const t = pl.accommodationPage;

export const metadata = { title: pl.nav.accommodation };

const kmFmt = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 1 });

type Place = {
  id: string;
  name: string;
  address: string | null;
  distanceKm: number | null;
  url: string | null;
  phone: string | null;
  discountCode: string | null;
  notes: string | null;
};

/**
 * Places to stay, in the couple's order. The household's assigned place comes
 * first, with the nights it asked for. Closed to visitors without a session
 * until the public window; even then discount codes stay with guests.
 */
export default async function Page() {
  const viewer = await requireInfoAccess();
  const invitation = await getCurrentInvitation();

  const rows = await db.query.accommodations.findMany({
    columns: {
      id: true,
      name: true,
      address: true,
      distanceKm: true,
      url: true,
      phone: true,
      discountCode: true,
      notes: true,
    },
    orderBy: (a, { asc }) => [asc(a.sortOrder), asc(a.name)],
  });

  const places = viewer
    ? rows
    : rows.map((p) => ({ ...p, discountCode: null }));

  const yours = places.find((p) => p.id === invitation?.accommodationId);
  const others = places.filter((p) => p !== yours);

  // Until the household saves its own answer, the couple's preset.
  const l = invitation?.logistics;
  const needs = l
    ? l.needsAccommodation
    : (invitation?.defaultNeedsAccommodation ?? false);
  const nights = needs
    ? describeNights(
        l ? l.accommodationNights : invitation?.defaultAccommodationNights,
      )
    : null;

  return (
    <GuestPage title={pl.nav.accommodation} lead={t.lead}>
      {places.length === 0 && <p className="text-dwor-ink/80">{t.empty}</p>}

      {yours && (
        <section aria-labelledby="nocleg-wasz" className="space-y-3">
          <h2
            id="nocleg-wasz"
            className="flex items-center gap-2 text-sm font-semibold tracking-[0.18em] text-dwor-moss uppercase"
          >
            <BedDouble aria-hidden className="size-5 shrink-0" />
            {t.yours}
          </h2>
          <PlaceCard place={yours} highlight nights={nights} />
        </section>
      )}

      {others.length > 0 && (
        <section aria-labelledby="noclegi-inne" className="space-y-3">
          {yours && (
            <h2
              id="noclegi-inne"
              className="font-display text-2xl font-semibold"
            >
              {t.others}
            </h2>
          )}
          <ul className="space-y-5">
            {others.map((p) => (
              <li key={p.id}>
                <PlaceCard place={p} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </GuestPage>
  );
}

function PlaceCard({
  place: p,
  highlight,
  nights,
}: {
  place: Place;
  highlight?: boolean;
  nights?: string | null;
}) {
  // Phone is free text in admin: link the normalized number when it parses.
  const phone = p.phone ? normalizePhone(p.phone) : null;
  return (
    <article
      className={cn(
        guestCard,
        highlight && "border-2 border-dwor-gold bg-dwor-cream/60",
      )}
    >
      <h3 className="font-display text-3xl leading-tight font-semibold">
        {p.name}
      </h3>
      {p.distanceKm != null && (
        <p className="text-sm font-semibold tracking-[0.18em] text-dwor-moss uppercase">
          {t.distance(kmFmt.format(p.distanceKm))}
        </p>
      )}
      {p.address && (
        <address className="mt-2 flex items-start gap-1.5 text-base text-dwor-ink/80 not-italic">
          <MapPin aria-hidden className="mt-1 size-4 shrink-0" />
          {p.address}
        </address>
      )}
      {nights && (
        <p className="mt-3 text-base font-medium">{t.yourNights(nights)}</p>
      )}
      {p.notes && (
        <p className="mt-3 text-base whitespace-pre-line">{p.notes}</p>
      )}
      {p.discountCode && (
        <div className="mt-4 rounded-xl border border-dashed border-dwor-moss/50 px-4 py-3">
          <p className="text-sm text-dwor-ink/80">{t.discountCode}</p>
          <p className="font-mono text-xl font-semibold tracking-wider select-all">
            {p.discountCode}
          </p>
          <p className="text-sm text-dwor-ink/80">{t.discountCodeHint}</p>
        </div>
      )}
      <div className="mt-4 flex flex-col items-start border-t border-dwor-gold/40 pt-2">
        {p.phone && (
          <GuestLink href={`tel:${phone ?? p.phone.replace(/[^\d+]/g, "")}`}>
            <Phone aria-hidden className="size-4 shrink-0" />
            {t.call(phone ? formatPhone(phone) : p.phone)}
          </GuestLink>
        )}
        {p.url && (
          <GuestLink href={p.url} external>
            <ExternalLink aria-hidden className="size-4 shrink-0" />
            {t.website}
            <span className="sr-only"> ({p.name})</span>
          </GuestLink>
        )}
        {p.address && (
          <GuestLink
            href={googleMapsHref({ name: p.name, address: p.address })}
            external
          >
            <MapPin aria-hidden className="size-4 shrink-0" />
            {t.showOnMap}
            <span className="sr-only"> ({p.name})</span>
          </GuestLink>
        )}
      </div>
    </article>
  );
}
