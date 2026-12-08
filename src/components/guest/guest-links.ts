import { pl } from "@/content/pl";

/**
 * Every guest menu entry, in menu order. The guest layout filters it down to
 * what the viewer can use (`visibleGuestLinks()` in lib/guest-nav.ts).
 */
export const guestLinks = [
  ["/", pl.nav.home],
  ["/zaproszenie", pl.nav.rsvp],
  ["/plan", pl.nav.plan],
  ["/miejsca", pl.nav.venues],
  ["/noclegi", pl.nav.accommodation],
  ["/zdjecia", pl.nav.photos],
  ["/ksiega-gosci", pl.nav.guestbook],
  ["/muzyka", pl.nav.music],
  ["/stol", pl.nav.seat],
] as const;

export type GuestLink = (typeof guestLinks)[number];
export type GuestHref = GuestLink[0];
