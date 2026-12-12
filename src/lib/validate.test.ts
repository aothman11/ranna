import { describe, expect, it } from "vitest";
import { cleanName, isPin, isSlug } from "./validate";
describe("validate", () => {
  it("slug: lowercase, digits, inner dashes, 2-30 chars", () => {
    ["ab", "my-cafe", "cafe2", "a1-b2-c3"].forEach((s) => expect(isSlug(s)).toBe(true));
    ["a", "-ab", "ab-", "My-Cafe", "my cafe", "مقهى", "a".repeat(31), "../x", ""].forEach((s) => expect(isSlug(s)).toBe(false));
  });
  it("pin: exactly 4 digits", () => {
    expect(isPin("0042")).toBe(true);
    ["123", "12345", "12a4", "", 1234 as unknown as string].forEach((p) => expect(isPin(p)).toBe(false));
  });
  it("name: trimmed, 1-60 chars", () => {
    expect(cleanName("  مقهى  ")).toBe("مقهى");
    expect(cleanName("   ")).toBeNull(); expect(cleanName("x".repeat(61))).toBeNull(); expect(cleanName(5)).toBeNull();
  });
});
