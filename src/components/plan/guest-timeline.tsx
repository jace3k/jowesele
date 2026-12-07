import { MapPin } from "lucide-react";
import { pl } from "@/content/pl";
import { formatDayMonth, formatTime, warsawIsoDay } from "@/lib/dates";
import type { GuestPlanEvent } from "@/lib/schedule/guest-view";

/** Public day plan: one timeline per event, only guest-visible steps. */
export function GuestTimeline({ events }: { events: GuestPlanEvent[] }) {
  const withItems = events.filter((e) => e.items.length > 0);
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-10 px-4 py-10">
      <h1 className="font-display text-4xl font-semibold">{pl.nav.plan}</h1>
      {withItems.length === 0 && (
        <p className="text-muted-foreground">{pl.planPage.empty}</p>
      )}
      {withItems.map((event) => {
        const eventDay = warsawIsoDay(event.startsAt);
        return (
          <section key={event.id} className="space-y-4">
            <h2>
              <span className="block font-display text-3xl font-semibold">
                {event.name}
              </span>
              <span className="text-muted-foreground">
                {formatDayMonth(event.startsAt)} · {event.venueName}
              </span>
            </h2>
            <ol className="relative space-y-5 border-l-2 border-dwor-moss/40 pl-5">
              {event.items.map((item) => (
                <li key={item.id} className="relative">
                  <span
                    aria-hidden
                    className="absolute top-2 -left-[1.6rem] size-3 rounded-full border-2 border-dwor-moss bg-background"
                  />
                  <p className="font-display text-2xl leading-tight font-semibold tabular-nums">
                    {formatTime(item.startsAt)}
                    {warsawIsoDay(item.startsAt) !== eventDay && (
                      <span className="ml-2 font-sans text-sm font-normal text-muted-foreground">
                        {formatDayMonth(item.startsAt)}
                      </span>
                    )}
                  </p>
                  <p className="text-lg font-medium">{item.title}</p>
                  {item.location && (
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <MapPin aria-hidden className="size-4 shrink-0" />
                      {item.location}
                    </p>
                  )}
                  {item.description && (
                    <p className="mt-1 whitespace-pre-line text-muted-foreground">
                      {item.description}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
