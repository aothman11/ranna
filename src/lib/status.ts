import { UNDO_WINDOW_MS } from "./config";

export type Status = "preparing" | "ready" | "delivered" | "cancelled";
export interface Order {
  id: string;
  cafe_id: string;
  receipt_number: number;
  business_date: string;
  customer_name: string | null;
  items_text: string | null;
  status: Status;
  prev_status: Status | null;
  created_at: string;
  scanned_at: string | null;
  ready_at: string | null;
  delivered_at: string | null;
  last_action_at: string | null;
}
export type Action = "ready" | "delivered" | "undo" | "cancel";

const NEXT: Record<Action, Partial<Record<Status, Status>>> = {
  ready: { preparing: "ready" },
  delivered: { ready: "delivered" },
  cancel: { preparing: "cancelled", ready: "cancelled" },
  undo: {},
};

/** Returns the patch to apply, or an error string. Pure: `now` is injected. */
export function applyAction(
  o: Pick<Order, "status" | "prev_status" | "last_action_at" | "ready_at">,
  action: Action,
  now: Date
): { patch: Partial<Order> } | { error: string } {
  const iso = now.toISOString();
  if (action === "undo") {
    if (!o.prev_status || !o.last_action_at) return { error: "nothing_to_undo" };
    if (now.getTime() - new Date(o.last_action_at).getTime() > UNDO_WINDOW_MS) return { error: "undo_expired" };
    return {
      patch: {
        status: o.prev_status,
        prev_status: null,
        last_action_at: null,
        ready_at: o.prev_status === "preparing" ? null : o.ready_at,
        delivered_at: null,
      },
    };
  }
  const to = NEXT[action][o.status];
  if (!to) return { error: "invalid_transition" };
  const patch: Partial<Order> = { status: to, prev_status: o.status, last_action_at: iso };
  if (to === "ready") patch.ready_at = iso;
  if (to === "delivered") patch.delivered_at = iso;
  return { patch };
}

/** Queue position = number of Preparing orders with a lower receipt number. */
export function queuePosition(order: Pick<Order, "receipt_number" | "status">, all: Pick<Order, "receipt_number" | "status">[]): number {
  if (order.status !== "preparing") return 0;
  return all.filter((o) => o.status === "preparing" && o.receipt_number < order.receipt_number).length;
}

export function waitMinutes(createdAt: string, now: Date, readyAt?: string | null): number {
  const end = readyAt ? new Date(readyAt).getTime() : now.getTime();
  return Math.max(0, Math.floor((end - new Date(createdAt).getTime()) / 60000));
}

export function canUndo(o: Pick<Order, "prev_status" | "last_action_at">, now: Date): boolean {
  return !!o.prev_status && !!o.last_action_at && now.getTime() - new Date(o.last_action_at).getTime() <= UNDO_WINDOW_MS;
}

/** "You're next": fire once, when the customer's queue position drops to 0 from a positive number while still preparing. */
export function shouldAlertNext(prevAhead: number | null, ahead: number, status: Status): boolean {
  return status === "preparing" && prevAhead !== null && prevAhead > 0 && ahead === 0;
}
