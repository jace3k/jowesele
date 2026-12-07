import { pl } from "@/content/pl";

// TODO(guest-ui): hide links the guest can't use (e.g. seat before seating is published).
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
