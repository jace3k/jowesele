import { describe, expect, it } from "vitest";
import { rsvpSubmissionSchema } from "@/lib/validation/rsvp";

const guestId = "3f9a1c2b-0000-4000-8000-000000000001";
const eventId = "3f9a1c2b-0000-4000-8000-000000000002";

const base = {
  guests: [{ guestId, events: [{ eventId, status: "attending" }] }],
  logistics: {},
};

describe("rsvpSubmissionSchema", () => {
  it("accepts a minimal submission and applies defaults", () => {
    const r = rsvpSubmissionSchema.parse(base);
    expect(r.guests[0]?.diet).toBe("standard");
    expect(r.guests[0]?.smsOptIn).toBe(false);
  });

  it("normalizes phone numbers to E.164", () => {
    const r = rsvpSubmissionSchema.parse({
      ...base,
      guests: [{ ...base.guests[0], phone: "600 100 200", smsOptIn: true }],
    });
    expect(r.guests[0]?.phone).toBe("+48600100200");
  });

  it("requires a phone number for SMS opt-in", () => {
    const r = rsvpSubmissionSchema.safeParse({
      ...base,
      guests: [{ ...base.guests[0], smsOptIn: true }],
    });
    expect(r.success).toBe(false);
  });

  it("rejects invalid status and non-uuid ids", () => {
    expect(
      rsvpSubmissionSchema.safeParse({
        ...base,
        guests: [{ guestId: "x", events: [{ eventId, status: "maybe" }] }],
      }).success,
    ).toBe(false);
  });

  it("turns empty strings into null", () => {
    const r = rsvpSubmissionSchema.parse({
      ...base,
      guests: [{ ...base.guests[0], allergies: "  ", email: "" }],
    });
    expect(r.guests[0]?.allergies).toBeNull();
    expect(r.guests[0]?.email).toBeNull();
  });
});
