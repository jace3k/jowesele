import { MapPin } from "lucide-react";
import { GuestNote, GuestPage, guestCard } from "@/components/guest/guest-page";
import { pl } from "@/content/pl";
import { formatDayMonth, formatTime, warsawIsoDay } from "@/lib/dates";
import type { GuestPlanEvent } from "@/lib/schedule/guest-view";

/** Public day plan: one timeline card per event, only guest-visible steps. */
export function GuestTimeline({ events }: { events: GuestPlanEvent[] }) {
  const withItems = events.filter((e) => e.items.length > 0);
  return (
    <GuestPage title={pl.nav.plan}>
      {withItems.length === 0 && <GuestNote>{pl.planPage.empty}</GuestNote>}
      {withItems.map((event) => {
        const eventDay = warsawIsoDay(event.startsAt);
        return (
          <section key={event.id} className={`${guestCard} space-y-5 sm:p-6`}>
            <h2>
              <span className="block font-display text-3xl font-semibold italic">
                {event.name}
              </span>
              <span className="mt-1 block text-base text-dwor-ink/75">
                {formatDayMonth(event.startsAt)} · {event.venueName}
              </span>
            </h2>
            <ol className="relative ml-1.5 space-y-5 border-l-2 border-dwor-gold/60 pl-5">
              {event.items.map((item) => (
                <li key={item.id} className="relative">
                  <span
                    aria-hidden
                    className="absolute top-2 -left-[1.6rem] size-3 rounded-full border-2 border-dwor-moss bg-white"
                  />
                  <p className="font-display text-2xl leading-tight font-semibold text-dwor-moss tabular-nums">
                    {formatTime(item.startsAt)}
                    {warsawIsoDay(item.startsAt) !== eventDay && (
                      <span className="ml-2 font-sans text-sm font-normal text-dwor-ink/75">
                        {formatDayMonth(item.startsAt)}
                      </span>
                    )}
                  </p>
                  <p className="text-lg font-medium">{item.title}</p>
                  {item.location && (
                    <p className="flex items-center gap-1.5 text-dwor-ink/75">
                      <MapPin aria-hidden className="size-4 shrink-0" />
                      {item.location}
                    </p>
                  )}
                  {item.description && (
                    <p className="mt-1 whitespace-pre-line text-dwor-ink/75">
                      {item.description}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </GuestPage>
  );
}
