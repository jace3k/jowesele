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

export type RsvpEvent = {
  id: string;
  name: string;
  when: string;
  /** Calendar day of the event, YYYY-MM-DD (Europe/Warsaw). */
  day: string;
};

/** The companion a guest may bring; null = coming without one. */
export type PlusOne = {
  firstName: string;
  lastName: string;
  diet: Diet;
  /** eventId → answer (null = not answered yet) */
  answers: Record<string, Status | null>;
};

/** Where a save was started, so its message shows next to that control. */
type Source = "answer" | "guest" | "notes" | "plusOne";
type Message = { source: Source; kind: "ok" | "error"; text: string };

type Patch = {
  guests?: RsvpFormGuest[];
  logistics?: Logistics;
  plusOne?: PlusOne | null;
};

/** Which preferences the couple enabled for this invitation. */
export type EnabledPrefs = {
  diet: boolean;
  accommodation: boolean;
  notes: boolean;
};

type RsvpContextValue = {
  prefs: EnabledPrefs;
  open: boolean;
  allowPlusOne: boolean;
  events: RsvpEvent[];
  guests: RsvpFormGuest[];
  logistics: Logistics;
  plusOne: PlusOne | null;
  lastSaved: string | null;
  pending: boolean;
  message: Message | null;
  /** Saves the current state with `patch` applied; reverts on failure. */
  save: (source: Source, patch?: Patch) => void;
};

const RsvpContext = createContext<RsvpContextValue | null>(null);

export function useRsvp() {
  const ctx = use(RsvpContext);
  if (!ctx) throw new Error("useRsvp must be used inside <RsvpProvider>");
  return ctx;
}

/**
 * Answer state of the invitation card: the yes/no buttons, the per-guest
 * diet, the companion and the household note all edit and save the same
 * submission (fields the card doesn't show, like transport, are passed
 * through unchanged).
 */
export function RsvpProvider({
  prefs,
  open,
  allowPlusOne,
  events,
  guests: initialGuests,
  logistics: initialLogistics,
  plusOne: initialPlusOne,
  lastSaved: initialLastSaved,
  children,
}: {
  prefs: EnabledPrefs;
  open: boolean;
  allowPlusOne: boolean;
  events: RsvpEvent[];
  guests: RsvpFormGuest[];
  logistics: Logistics;
  plusOne: PlusOne | null;
  lastSaved: string | null;
  children: ReactNode;
}) {
  const [guests, setGuests] = useState(initialGuests);
  const [logistics, setLogistics] = useState(initialLogistics);
  const [plusOne, setPlusOne] = useState(initialPlusOne);
  const [lastSaved, setLastSaved] = useState(initialLastSaved);
  const [message, setMessage] = useState<Message | null>(null);
  const [pending, startTransition] = useTransition();

  function save(source: Source, patch: Patch = {}) {
    const previous = { guests, logistics, plusOne };
    const next = { ...previous, ...patch };
    setGuests(next.guests);
    setLogistics(next.logistics);
    setPlusOne(next.plusOne);
    setMessage(null);
    const l = next.logistics;
    const payload = {
      guests: next.guests.map((g) => ({
        guestId: g.id,
        events: events.map((ev) => ({
          eventId: ev.id,
          status: g.answers[ev.id] ?? "declined",
        })),
        diet: g.diet,
        allergies: g.allergies,
        needsHighChair: g.isChild && g.needsHighChair,
      })),
      plusOne: next.plusOne && {
        firstName: next.plusOne.firstName,
        lastName: next.plusOne.lastName,
        diet: next.plusOne.diet,
        events: events.map((ev) => ({
          eventId: ev.id,
          status: next.plusOne!.answers[ev.id] ?? "declined",
        })),
      },
      logistics: {
        needsAccommodation: l.needsAccommodation,
        accommodationNights: l.accommodationNights,
        transport: l.transport,
        rideSeatsOffered:
          l.transport === "offer_ride" ? l.rideSeatsOffered : null,
        notes: l.notes,
      },
    };
    startTransition(async () => {
      const res = await saveRsvp(payload);
      if (res.ok) {
        setLastSaved(formatDateTime(new Date(res.savedAt)));
        setMessage({ source, kind: "ok", text: pl.rsvp.saved });
        return;
      }
      setGuests(previous.guests);
      setLogistics(previous.logistics);
      setPlusOne(previous.plusOne);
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
        prefs,
        open,
        allowPlusOne,
        events,
        guests,
        logistics,
        plusOne,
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
