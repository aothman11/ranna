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

import { cleanFirstName, parseReceipt } from "./validate";
import { bearerKey, hashPosKey, newPosKey, posKeyOk } from "./auth";
describe("POS helpers", () => {
  it("parseReceipt: number or digit string, int4 range; undefined if absent; null if invalid", () => {
    expect(parseReceipt(1234)).toBe(1234); expect(parseReceipt(" 77 ")).toBe(77); expect(parseReceipt("100234")).toBe(100234);
    expect(parseReceipt(undefined)).toBeUndefined(); expect(parseReceipt("")).toBeUndefined(); expect(parseReceipt(null)).toBeUndefined();
    [0, -1, 1.5, "12a", "1e3", 2147483648, "99999999999", {}, true].forEach((v) => expect(parseReceipt(v)).toBeNull());
  });
  it("cleanFirstName trims and caps at 20", () => { expect(cleanFirstName("  Sara ")).toBe("Sara"); expect(cleanFirstName("x".repeat(50))).toHaveLength(20); expect(cleanFirstName("  ")).toBeNull(); expect(cleanFirstName(3)).toBeNull(); });
  it("POS keys: hashed at rest, verified in constant time, wrong/empty/none rejected", () => {
    const k = newPosKey(); expect(k).toMatch(/^rk_[A-Za-z0-9_-]{40,}$/);
    const h = hashPosKey(k); expect(h).not.toContain(k); expect(posKeyOk(k, h)).toBe(true);
    expect(posKeyOk(newPosKey(), h)).toBe(false); expect(posKeyOk("", h)).toBe(false); expect(posKeyOk(k, null)).toBe(false); expect(posKeyOk(k, undefined)).toBe(false);
  });
  it("bearerKey reads Authorization Bearer or X-API-Key", () => {
    expect(bearerKey(new Request("http://x", { headers: { authorization: "Bearer abc" } }))).toBe("abc");
    expect(bearerKey(new Request("http://x", { headers: { "x-api-key": "def" } }))).toBe("def");
    expect(bearerKey(new Request("http://x"))).toBe("");
  });
});
