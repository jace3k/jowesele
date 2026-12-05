import { describe, expect, it } from "vitest";
import { formatPhone, normalizePhone } from "@/lib/phone";

describe("normalizePhone", () => {
  it.each([
    ["600 100 200", "+48600100200"],
    ["+48 600-100-200", "+48600100200"],
    ["0048600100200", "+48600100200"],
    ["+49 1512 3456789", "+4915123456789"],
  ])("%s → %s", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each(["", "   ", "123", "abc"])("rejects %j", (input) => {
    expect(normalizePhone(input)).toBeNull();
  });

  it("formats for display", () => {
    expect(formatPhone("+48600100200")).toBe("+48 600 100 200");
  });
});
