import { describe, expect, it } from "vitest";
import {
  generateToken,
  isWellFormedToken,
  safeEqual,
  shortId,
  TOKEN_LENGTH,
} from "@/lib/tokens";

describe("invitation tokens", () => {
  it("are 22-char base64url strings (128 bits)", () => {
    const t = generateToken();
    expect(t).toHaveLength(TOKEN_LENGTH);
    expect(isWellFormedToken(t)).toBe(true);
    expect(Buffer.from(t, "base64url")).toHaveLength(16);
  });

  it("are unique", () => {
    const set = new Set(Array.from({ length: 5000 }, generateToken));
    expect(set.size).toBe(5000);
  });

  it("rejects malformed input", () => {
    for (const bad of [
      "",
      "short",
      "a".repeat(23),
      "abc/def+ghi=jklmnopqrs",
      null,
      42,
    ]) {
      expect(isWellFormedToken(bad)).toBe(false);
    }
  });

  it("compares in constant time", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });

  it("derives short ids", () => {
    expect(shortId("3f9a1c2b-0000-4000-8000-000000000000")).toBe("3f9a1c");
  });
});
