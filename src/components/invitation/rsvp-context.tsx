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
type Source = "quick" | "details";
type Message = { source: Source; kind: "ok" | "error"; text: string };

type RsvpContextValue = {
  open: boolean;
  events: RsvpEvent[];
  guests: RsvpFormGuest[];
  logistics: Logistics;
  lastSaved: string | null;
  pending: boolean;
  message: Message | null;
  updateGuest: (id: string, patch: Partial<RsvpFormGuest>) => void;
  updateLogistics: (patch: Partial<Logistics>) => void;
  setMessage: (m: Message | null) => void;
  /** Saves the given guests (default: current state); reverts on failure. */
  save: (source: Source, guests?: RsvpFormGuest[]) => void;
};

const RsvpContext = createContext<RsvpContextValue | null>(null);

export function useRsvp() {
  const ctx = use(RsvpContext);
  if (!ctx) throw new Error("useRsvp must be used inside <RsvpProvider>");
  return ctx;
}

/**
 * Shared answer state of the invitation page: the one-tap switch on the card
 * and the detailed form below edit and save the same data.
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

  const updateGuest = (id: string, patch: Partial<RsvpFormGuest>) =>
    setGuests((gs) => gs.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  const updateLogistics = (patch: Partial<Logistics>) =>
    setLogistics((l) => ({ ...l, ...patch }));

  function save(source: Source, next: RsvpFormGuest[] = guests) {
    const previous = guests;
    setGuests(next);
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
        needsAccommodation: logistics.needsAccommodation,
        accommodationNights: logistics.accommodationNights,
        transport: logistics.transport,
        rideSeatsOffered:
          logistics.transport === "offer_ride"
            ? logistics.rideSeatsOffered
            : null,
        notes: logistics.notes,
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
        updateGuest,
        updateLogistics,
        setMessage,
        save,
      }}
    >
      {children}
    </RsvpContext>
  );
}
