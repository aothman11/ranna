import { readToken } from "./auth";
import { businessDate, getStore } from "./store";
import { queuePosition, type Order } from "./status";

/** Resolve a token to an order. Tokens only work on the business date they were issued. */
export async function orderFromToken(token: string): Promise<Order | null> {
  const p = readToken<{ o: string; d: string }>(token);
  if (!p || p.d !== businessDate()) return null;
  return getStore().getOrder(p.o);
}
export async function customerView(o: Order) {
  const all = await getStore().listOrders(o.cafe_id, o.business_date);
  return {
    receipt_number: o.receipt_number, status: o.status, ahead: queuePosition(o, all),
    scanned_at: o.scanned_at, ready_at: o.ready_at, rings: o.rings ?? 0, now: new Date().toISOString(),
  };
}
