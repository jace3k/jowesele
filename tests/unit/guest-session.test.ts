import { describe, expect, it } from "vitest";
import {
  decodeGuestSession,
  encodeGuestSession,
  GUEST_SESSION_MAX_AGE_S,
} from "@/lib/guest-session-core";

const secret = "s".repeat(32);
const payload = {
  kind: "invitation" as const,
  sub: "inv-1",
  ver: 1,
  iat: 1_000_000,
};

describe("guest session cookie", () => {
  it("round-trips", () => {
    expect(
      decodeGuestSession(
        encodeGuestSession(payload, secret),
        secret,
        payload.iat,
      ),
    ).toEqual(payload);
  });

  it("rejects a wrong secret or tampered payload", () => {
    const value = encodeGuestSession(payload, secret);
    expect(decodeGuestSession(value, "x".repeat(32), payload.iat)).toBeNull();
    const [, sig] = value.split(".");
    const forged = Buffer.from(
      JSON.stringify({ ...payload, sub: "inv-2" }),
    ).toString("base64url");
    expect(
      decodeGuestSession(`${forged}.${sig}`, secret, payload.iat),
    ).toBeNull();
  });

  it("expires", () => {
    const value = encodeGuestSession(payload, secret);
    expect(
      decodeGuestSession(
        value,
        secret,
        payload.iat + GUEST_SESSION_MAX_AGE_S + 1,
      ),
    ).toBeNull();
  });

  it("rejects garbage", () => {
    for (const v of [undefined, "", "a.b.c", "nodot", "x".repeat(2000)]) {
      expect(decodeGuestSession(v, secret)).toBeNull();
    }
  });
});
