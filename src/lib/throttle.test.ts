import { describe, expect, it } from "vitest";
import { MemoryThrottle } from "./throttleMemory";

describe("MemoryThrottle (same rules as the SQL in 0004)", () => {
  const mk = () => { let t = 1_000_000; const th = new MemoryThrottle(() => t); return { th, adv: (s: number) => { t += s * 1000; } }; };
  it("locks after max failures, not before", () => {
    const { th } = mk();
    for (let i = 0; i < 4; i++) th.fail("k", 5, 900);
    expect(th.locked("k")).toBe(false);
    th.fail("k", 5, 900);
    expect(th.locked("k")).toBe(true);
  });
  it("unlocks after the lock window and the count restarts", () => {
    const { th, adv } = mk();
    for (let i = 0; i < 5; i++) th.fail("k", 5, 900);
    adv(899); expect(th.locked("k")).toBe(true);
    adv(2); expect(th.locked("k")).toBe(false);
    for (let i = 0; i < 4; i++) th.fail("k", 5, 900);
    expect(th.locked("k")).toBe(false); // fresh count, only 4
  });
  it("old failures decay: spaced-out typos never lock", () => {
    const { th, adv } = mk();
    for (let i = 0; i < 20; i++) { th.fail("k", 5, 900); adv(1000); }
    expect(th.locked("k")).toBe(false);
  });
  it("clear resets, and keys are independent", () => {
    const { th } = mk();
    for (let i = 0; i < 5; i++) th.fail("a", 5, 900);
    expect(th.locked("b")).toBe(false);
    th.clear("a"); expect(th.locked("a")).toBe(false);
  });
});

import { checkSession, hashPin, makeSession } from "./auth";
describe("staff session is bound to the PIN", () => {
  const cafe = { id: "c1", staff_pin_hash: hashPin("1111") };
  it("valid for the same PIN hash", () => expect(checkSession(makeSession(cafe.id, cafe.staff_pin_hash), cafe)).toBe(true));
  it("dies when the PIN is changed", () => expect(checkSession(makeSession(cafe.id, cafe.staff_pin_hash), { ...cafe, staff_pin_hash: hashPin("2222") })).toBe(false));
  it("rejects another cafe and missing cookie", () => {
    const c = makeSession(cafe.id, cafe.staff_pin_hash);
    expect(checkSession(c, { ...cafe, id: "c2" })).toBe(false);
    expect(checkSession(undefined, cafe)).toBe(false);
  });
});
