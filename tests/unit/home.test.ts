import { describe, expect, it } from "vitest";
import { daysUntil, formatIsoDay } from "@/lib/dates";
import { invitationCodeSchema } from "@/lib/validation/invitation-code";

describe("daysUntil", () => {
  it("counts calendar days in Europe/Warsaw", () => {
    // 23:30 UTC on 17 June is already 18 June in Warsaw (UTC+2).
    expect(daysUntil("2027-06-19", new Date("2027-06-17T23:30:00Z"))).toBe(1);
    expect(daysUntil("2027-06-19", new Date("2027-06-17T12:00:00Z"))).toBe(2);
  });

  it("is 0 on the day and negative afterwards", () => {
    expect(daysUntil("2027-06-19", new Date("2027-06-19T08:00:00Z"))).toBe(0);
    expect(daysUntil("2027-06-19", new Date("2027-06-21T08:00:00Z"))).toBe(-2);
  });
});

describe("formatIsoDay", () => {
  it("formats in Polish", () => {
    expect(formatIsoDay("2027-06-19")).toBe("19 czerwca 2027");
  });
});

describe("invitationCodeSchema", () => {
  const token = "AbCdEfGhIjKlMnOpQrStUv";

  it("accepts a bare token with whitespace", () => {
    expect(invitationCodeSchema.parse(`  ${token} `)).toBe(token);
  });

  it("extracts the token from a pasted link", () => {
    expect(
      invitationCodeSchema.parse(`https://example.pl/g/${token}?x=1`),
    ).toBe(token);
  });

  it("rejects malformed codes", () => {
    expect(invitationCodeSchema.safeParse("abc").success).toBe(false);
    expect(invitationCodeSchema.safeParse(`${token}!`).success).toBe(false);
  });
});
