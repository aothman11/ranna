import { describe, expect, it } from "vitest";
import { applyAction, canUndo, queuePosition, waitMinutes } from "./status";

const t0 = new Date("2026-01-01T10:00:00Z");
const base = { status: "preparing" as const, prev_status: null, last_action_at: null, ready_at: null };

describe("applyAction", () => {
  it("preparing -> ready sets ready_at and remembers prev", () => {
    const r = applyAction(base, "ready", t0);
    expect("patch" in r && r.patch).toMatchObject({ status: "ready", prev_status: "preparing", ready_at: t0.toISOString() });
  });
  it("rejects skipping steps", () => {
    expect(applyAction(base, "delivered", t0)).toEqual({ error: "invalid_transition" });
    expect(applyAction({ ...base, status: "delivered" }, "ready", t0)).toEqual({ error: "invalid_transition" });
  });
  it("undo within 30s restores preparing and clears ready_at", () => {
    const ready = { status: "ready" as const, prev_status: "preparing" as const, last_action_at: t0.toISOString(), ready_at: t0.toISOString() };
    const r = applyAction(ready, "undo", new Date(t0.getTime() + 29_000));
    expect("patch" in r && r.patch).toMatchObject({ status: "preparing", ready_at: null, prev_status: null });
  });
  it("undo after 30s is refused", () => {
    const ready = { status: "ready" as const, prev_status: "preparing" as const, last_action_at: t0.toISOString(), ready_at: t0.toISOString() };
    expect(applyAction(ready, "undo", new Date(t0.getTime() + 31_000))).toEqual({ error: "undo_expired" });
    expect(canUndo(ready, new Date(t0.getTime() + 31_000))).toBe(false);
  });
  it("undo with no history is refused", () => expect(applyAction(base, "undo", t0)).toEqual({ error: "nothing_to_undo" }));
  it("undo of delivered keeps ready_at", () => {
    const d = { status: "delivered" as const, prev_status: "ready" as const, last_action_at: t0.toISOString(), ready_at: "2026-01-01T09:55:00Z" };
    const r = applyAction(d, "undo", t0);
    expect("patch" in r && r.patch).toMatchObject({ status: "ready", ready_at: "2026-01-01T09:55:00Z" });
  });
  it("cannot cancel a delivered order", () => expect(applyAction({ ...base, status: "delivered" }, "cancel", t0)).toEqual({ error: "invalid_transition" }));
});

describe("queuePosition", () => {
  const all = [
    { receipt_number: 1, status: "ready" as const }, { receipt_number: 2, status: "preparing" as const },
    { receipt_number: 3, status: "preparing" as const }, { receipt_number: 4, status: "cancelled" as const },
    { receipt_number: 5, status: "preparing" as const },
  ];
  it("counts only preparing orders with lower numbers", () => {
    expect(queuePosition(all[1], all)).toBe(0);
    expect(queuePosition(all[2], all)).toBe(1);
    expect(queuePosition(all[4], all)).toBe(2);
  });
  it("is 0 when not preparing", () => expect(queuePosition(all[0], all)).toBe(0));
});

describe("waitMinutes", () => {
  it("floors minutes and freezes at ready", () => {
    expect(waitMinutes("2026-01-01T10:00:00Z", new Date("2026-01-01T10:07:59Z"))).toBe(7);
    expect(waitMinutes("2026-01-01T10:00:00Z", new Date("2026-01-01T11:00:00Z"), "2026-01-01T10:03:00Z")).toBe(3);
  });
});

import { shouldAlertNext } from "./status";
describe("shouldAlertNext", () => {
  it("fires only on the drop to 0 while preparing", () => {
    expect(shouldAlertNext(2, 0, "preparing")).toBe(true);
    expect(shouldAlertNext(1, 0, "preparing")).toBe(true);
    expect(shouldAlertNext(2, 1, "preparing")).toBe(false);
    expect(shouldAlertNext(0, 0, "preparing")).toBe(false);
    expect(shouldAlertNext(null, 0, "preparing")).toBe(false);
    expect(shouldAlertNext(1, 0, "ready")).toBe(false);
  });
});

describe("ring again / reopen", () => {
  const ready = { status: "ready" as const, prev_status: "preparing" as const, last_action_at: t0.toISOString(), ready_at: t0.toISOString(), rings: 1 };
  it("ready sets rings to 1", () => { const r = applyAction(base, "ready", t0); expect("patch" in r && r.patch.rings).toBe(1); });
  it("ring increments only while ready and keeps undo history", () => {
    const r = applyAction(ready, "ring", t0);
    expect("patch" in r && r.patch).toEqual({ rings: 2 });
    expect(applyAction(base, "ring", t0)).toEqual({ error: "invalid_transition" });
    expect(applyAction({ ...ready, status: "delivered" }, "ring", t0)).toEqual({ error: "invalid_transition" });
  });
  it("ring is capped", () => { const r = applyAction({ ...ready, rings: 20 }, "ring", t0); expect("patch" in r && r.patch.rings).toBe(20); });
  it("undo ready -> preparing resets rings", () => {
    const r = applyAction({ ...ready, rings: 3 }, "undo", new Date(t0.getTime() + 5000));
    expect("patch" in r && r.patch.rings).toBe(0);
  });
  it("reopen delivered -> ready rings the customer again, any time", () => {
    const d = { status: "delivered" as const, prev_status: null, last_action_at: null, ready_at: t0.toISOString(), rings: 1 };
    const r = applyAction(d, "reopen", new Date(t0.getTime() + 3600_000));
    expect("patch" in r && r.patch).toMatchObject({ status: "ready", rings: 2, delivered_at: null });
  });
  it("reopen cancelled -> preparing", () => {
    const c = { status: "cancelled" as const, prev_status: "preparing" as const, last_action_at: t0.toISOString(), ready_at: null, rings: 0 };
    const r = applyAction(c, "reopen", t0);
    expect("patch" in r && r.patch).toMatchObject({ status: "preparing", ready_at: null });
  });
  it("cannot reopen an active order", () => expect(applyAction(base, "reopen", t0)).toEqual({ error: "invalid_transition" }));
});
