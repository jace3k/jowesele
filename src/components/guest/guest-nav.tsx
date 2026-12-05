import Link from "next/link";
import { pl } from "@/content/pl";

const links = [
  ["/", pl.nav.home],
  ["/rsvp", pl.nav.rsvp],
  ["/plan", pl.nav.plan],
  ["/miejsca", pl.nav.venues],
  ["/noclegi", pl.nav.accommodation],
  ["/dojazd", pl.nav.transport],
  ["/faq", pl.nav.faq],
  ["/aktualnosci", pl.nav.announcements],
  ["/zdjecia", pl.nav.photos],
  ["/ksiega-gosci", pl.nav.guestbook],
  ["/muzyka", pl.nav.music],
  ["/stol", pl.nav.seat],
] as const;

// TODO(guest-ui): mobile-first bottom/tab navigation; hide links the guest can't use.
export function GuestNav() {
  return (
    <nav aria-label="Nawigacja" className="border-b">
      <ul className="mx-auto flex max-w-4xl flex-wrap gap-1 p-2">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link
              href={href}
              className="inline-flex min-h-11 items-center rounded-md px-3 hover:bg-muted"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
