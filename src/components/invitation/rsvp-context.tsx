"use client";

import {
  createContext,
  use,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { saveRsvp } from "@/app/(guest)/actions";
import { pl } from "@/content/pl";
import { formatDateTime } from "@/lib/dates";

export type Status = "attending" | "declined";
export type Diet = keyof typeof pl.rsvp.diets;
export type Transport = keyof typeof pl.rsvp.transports;

export type RsvpFormGuest = {
  id: string;
  name: string;
  isChild: boolean;
  /** eventId → answer (null = not answered yet) */
  answers: Record<string, Status | null>;
  diet: Diet;
  allergies: string;
  needsHighChair: boolean;
};

export type Logistics = {
  needsAccommodation: boolean;
  accommodationNights: string;
  transport: Transport | null;
  rideSeatsOffered: number | null;
  notes: string;
};

export type RsvpEvent = { id: string; name: string; when: string };

/** Where a save was started, so its message shows next to that control. */
type Source = "answer" | "diet" | "notes";
type Message = { source: Source; kind: "ok" | "error"; text: string };

type RsvpContextValue = {
  open: boolean;
  events: RsvpEvent[];
  guests: RsvpFormGuest[];
  logistics: Logistics;
  lastSaved: string | null;
  pending: boolean;
  message: Message | null;
  /** Saves the given state (default: current); reverts on failure. */
  save: (
    source: Source,
    guests?: RsvpFormGuest[],
    logistics?: Logistics,
  ) => void;
};

const RsvpContext = createContext<RsvpContextValue | null>(null);

export function useRsvp() {
  const ctx = use(RsvpContext);
  if (!ctx) throw new Error("useRsvp must be used inside <RsvpProvider>");
  return ctx;
}

/**
 * Answer state of the invitation card: the yes/no buttons, the per-guest
 * diet and the household note all edit and save the same submission (fields
 * the card doesn't show, like transport, are passed through unchanged).
 */
export function RsvpProvider({
  open,
  events,
  guests: initialGuests,
  logistics: initialLogistics,
  lastSaved: initialLastSaved,
  children,
}: {
  open: boolean;
  events: RsvpEvent[];
  guests: RsvpFormGuest[];
  logistics: Logistics;
  lastSaved: string | null;
  children: ReactNode;
}) {
  const [guests, setGuests] = useState(initialGuests);
  const [logistics, setLogistics] = useState(initialLogistics);
  const [lastSaved, setLastSaved] = useState(initialLastSaved);
  const [message, setMessage] = useState<Message | null>(null);
  const [pending, startTransition] = useTransition();

  function save(
    source: Source,
    next: RsvpFormGuest[] = guests,
    nextLogistics: Logistics = logistics,
  ) {
    const previous = guests;
    const previousLogistics = logistics;
    setGuests(next);
    setLogistics(nextLogistics);
    setMessage(null);
    const payload = {
      guests: next.map((g) => ({
        guestId: g.id,
        events: events.map((ev) => ({
          eventId: ev.id,
          status: g.answers[ev.id]!,
        })),
        diet: g.diet,
        allergies: g.allergies,
        needsHighChair: g.isChild && g.needsHighChair,
      })),
      logistics: {
        needsAccommodation: nextLogistics.needsAccommodation,
        accommodationNights: nextLogistics.accommodationNights,
        transport: nextLogistics.transport,
        rideSeatsOffered:
          nextLogistics.transport === "offer_ride"
            ? nextLogistics.rideSeatsOffered
            : null,
        notes: nextLogistics.notes,
      },
    };
    startTransition(async () => {
      const res = await saveRsvp(payload);
      if (res.ok) {
        setLastSaved(formatDateTime(new Date(res.savedAt)));
        setMessage({ source, kind: "ok", text: pl.rsvp.saved });
        return;
      }
      setGuests(previous);
      setLogistics(previousLogistics);
      const text =
        res.error === "session"
          ? pl.rsvp.sessionExpired
          : res.error === "closed"
            ? pl.rsvp.closed
            : res.error === "limited"
              ? pl.invitation.tooManyAttempts
              : pl.common.errorGeneric;
      setMessage({ source, kind: "error", text });
    });
  }

  return (
    <RsvpContext
      value={{
        open,
        events,
        guests,
        logistics,
        lastSaved,
        pending,
        message,
        save,
      }}
    >
      {children}
    </RsvpContext>
  );
}
