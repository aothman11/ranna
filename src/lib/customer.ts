import { readToken } from "./auth";
import { businessDate, getStore } from "./store";
import { queuePosition, type Order } from "./status";

/** Resolve a token to an order. Tokens only work on the business date they were issued. */
export async function orderFromToken(token: string): Promise<Order | null> {
  const p = readToken<{ o: string; d: string }>(token);
  if (!p || p.d !== businessDate()) return null;
  const o = await getStore().getOrder(p.o);
  if (!o) return null;
  const cafe = await getStore().getCafeById(o.cafe_id);
  return cafe && !cafe.settings?.paused ? o : null;
}
export async function customerView(o: Order) {
  const all = await getStore().listOrders(o.cafe_id, o.business_date);
  const cafe = await getStore().getCafeById(o.cafe_id);
  return {
    cafe_slug: cafe?.slug ?? null,
    receipt_number: o.receipt_number, status: o.status, ahead: queuePosition(o, all),
    scanned_at: o.scanned_at, ready_at: o.ready_at, rings: o.rings ?? 0, now: new Date().toISOString(),
  };
}
