import { describe, expect, it } from "vitest";
import { cleanName, isLoginPin, isNewPin, isSlug } from "./validate";
describe("validate", () => {
  it("slug: lowercase, digits, inner dashes, 2-30 chars", () => {
    ["ab", "my-cafe", "cafe2", "a1-b2-c3"].forEach((s) => expect(isSlug(s)).toBe(true));
    ["a", "-ab", "ab-", "My-Cafe", "my cafe", "مقهى", "a".repeat(31), "../x", ""].forEach((s) => expect(isSlug(s)).toBe(false));
  });
  it("new/changed PIN: exactly 6 digits", () => {
    expect(isNewPin("012345")).toBe(true);
    ["1234", "12345", "1234567", "12a456", "", 123456 as unknown as string].forEach((p) => expect(isNewPin(p)).toBe(false));
  });
  it("login PIN: legacy 4 up to 6 digits", () => {
    ["1234", "12345", "123456"].forEach((p) => expect(isLoginPin(p)).toBe(true));
    ["123", "1234567", "12 34", "abcd", ""].forEach((p) => expect(isLoginPin(p)).toBe(false));
  });
  it("name: trimmed, 1-60 chars", () => {
    expect(cleanName("  مقهى  ")).toBe("مقهى");
    expect(cleanName("   ")).toBeNull(); expect(cleanName("x".repeat(61))).toBeNull(); expect(cleanName(5)).toBeNull();
  });
});
