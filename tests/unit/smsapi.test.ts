import { describe, expect, it } from "vitest";
import { stripPolishDiacritics } from "@/lib/sms/smsapi";

describe("stripPolishDiacritics", () => {
  it("transliterates Polish letters", () => {
    expect(stripPolishDiacritics("Zażółć gęślą jaźń ŁÓDŹ")).toBe(
      "Zazolc gesla jazn LODZ",
    );
  });
});
