import { MapPin, Phone } from "lucide-react";
import { pl } from "@/content/pl";
import { formatDayMonth, formatTime, warsawIsoDay } from "@/lib/dates";
import type { CrewView } from "@/lib/schedule/crew-view";

const t = pl.crewPage;

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/**
 * A helper's day: every step of their events, their own steps highlighted
 * (gold rule + label, not colour alone) with the private note. Built for a
 * phone in a dark venue: large times, high contrast.
 */
export function CrewTimeline({ view }: { view: CrewView }) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-8 px-4 py-8">
      <header className="space-y-2">
        <p className="text-sm tracking-wide text-dwor-gold-soft uppercase">
          {t.hello(view.member.name, view.member.role)}
        </p>
        <h1 className="font-display text-4xl font-semibold">{t.title}</h1>
        <p className="text-dwor-cream/80">{t.intro}</p>
      </header>

      {view.events.length === 0 && (
        <p className="rounded-xl border border-dwor-cream/20 p-4">{t.empty}</p>
      )}

      {view.events.map((event) => {
        const eventDay = warsawIsoDay(event.startsAt);
        return (
          <section key={event.id} className="space-y-3">
            <h2 className="border-b border-dwor-cream/20 pb-2">
              <span className="block font-display text-2xl font-semibold">
                {event.name}
              </span>
              <span className="text-sm text-dwor-cream/75">
                {formatDayMonth(event.startsAt)} · {event.venueName}
              </span>
            </h2>
            <ol className="space-y-2">
              {event.items.map((item) => {
                const otherDay = warsawIsoDay(item.startsAt) !== eventDay;
                return (
                  <li
                    key={item.id}
                    className={
                      item.mine
                        ? "flex gap-4 rounded-xl border-l-4 border-dwor-gold bg-dwor-forest p-3"
                        : "flex gap-4 px-3 py-2"
                    }
                  >
                    <div className="w-16 shrink-0">
                      <p className="font-display text-2xl leading-tight font-semibold tabular-nums">
                        {formatTime(item.startsAt)}
                      </p>
                      {otherDay && (
                        <p className="text-xs text-dwor-cream/75">
                          {formatDayMonth(item.startsAt)}
                        </p>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      {item.mine && (
                        <p className="text-xs font-semibold tracking-wide text-dwor-gold-soft uppercase">
                          {t.yours}
                        </p>
                      )}
                      <p
                        className={
                          item.mine ? "text-lg font-semibold" : "font-medium"
                        }
                      >
                        {item.title}
                      </p>
                      {item.location && (
                        <p className="flex items-center gap-1.5 text-sm text-dwor-cream/80">
                          <MapPin aria-hidden className="size-4 shrink-0" />
                          {item.location}
                        </p>
                      )}
                      {item.description && (
                        <p className="text-sm whitespace-pre-line text-dwor-cream/80">
                          {item.description}
                        </p>
                      )}
                      {item.privateNote && (
                        <p className="rounded-lg bg-dwor-night/60 p-2 text-sm whitespace-pre-line">
                          <span className="font-semibold text-dwor-gold-soft">
                            {t.note}:{" "}
                          </span>
                          {item.privateNote}
                        </p>
                      )}
                      {item.with.length > 0 && (
                        <p className="text-sm text-dwor-cream/80">
                          {t.with}:{" "}
                          {item.with
                            .map((w) => `${w.name} (${w.role})`)
                            .join(", ")}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      {view.contacts.length > 0 && (
        <section className="space-y-3">
          <h2 className="border-b border-dwor-cream/20 pb-2 font-display text-2xl font-semibold">
            {t.contacts}
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {view.contacts.map((c) => (
              <li key={`${c.name}-${c.phone}`}>
                <a
                  href={telHref(c.phone)}
                  aria-label={t.call(c.name)}
                  className="flex min-h-14 items-center gap-3 rounded-xl border border-dwor-cream/25 px-4 py-2 hover:bg-dwor-forest focus-visible:ring-2 focus-visible:ring-dwor-gold focus-visible:outline-none"
                >
                  <Phone aria-hidden className="size-5 text-dwor-gold-soft" />
                  <span>
                    <span className="block font-medium">
                      {c.name}
                      {c.role && (
                        <span className="text-dwor-cream/75"> · {c.role}</span>
                      )}
                    </span>
                    <span className="text-sm text-dwor-cream/80 tabular-nums">
                      {c.phone}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
