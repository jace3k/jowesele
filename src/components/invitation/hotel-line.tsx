"use client";

import { pl } from "@/content/pl";
import { useRsvp } from "./rsvp-context";

/**
 * The hotel under the event list, styled like an event; shown only while
 * the household's answer is "needs accommodation", so it follows the
 * wizard's hotel step live.
 */
export function HotelLine({
  hotel,
}: {
  hotel: { name: string; address: string | null };
}) {
  const { logistics } = useRsvp();
  if (!logistics.needsAccommodation) return null;
  return (
    <li className="leading-snug">
      <p className="text-lg sm:text-xl">
        <span className="font-semibold">{pl.invitation.hotelLabel}</span>
        <span className="text-dwor-ink/45"> · </span>
        <span className="italic">{hotel.name}</span>
      </p>
      {hotel.address && (
        <p className="text-base text-dwor-ink/80">{hotel.address}</p>
      )}
    </li>
  );
}
