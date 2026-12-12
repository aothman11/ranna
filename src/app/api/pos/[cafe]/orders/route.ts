import { makeToken } from "@/lib/auth";
import { posAuth } from "@/lib/pos";
import { json } from "@/lib/staff";
import { businessDate, getStore } from "@/lib/store";
import { cleanFirstName, parseReceipt } from "@/lib/validate";

/**
 * POST /api/pos/{cafe}/orders   Authorization: Bearer <key>   (or X-API-Key)
 * Body: { "receipt_number"?: 1234, "customer_name"?: "Sara" }
 * Idempotent per (cafe, receipt_number, day): a retry returns the existing order (200) instead of a duplicate.
 */
export async function POST(req: Request, { params }: { params: Promise<{ cafe: string }> }) {
  const a = await posAuth(req, (await params).cafe);
  if ("res" in a) return a.res;
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return json({ error: "invalid_json" }, 400);
  const receipt = parseReceipt((b as Record<string, unknown>).receipt_number);
  if (receipt === null) return json({ error: "invalid_receipt_number" }, 400);
  const name = cleanFirstName((b as Record<string, unknown>).customer_name);
  const store = getStore(), bd = businessDate();
  let status = 201, order;
  if (receipt === undefined) order = await store.createOrder(a.cafe.id, bd, { customer_name: name }); // auto-number, like the barista button
  else {
    const existing = await store.findByNumber(a.cafe.id, bd, receipt);
    if (existing) { order = existing; status = 200; } else order = await store.createOrderWithNumber(a.cafe.id, bd, receipt, name);
  }
  const token = makeToken({ o: order.id, d: order.business_date });
  return json({ order_id: order.id, receipt_number: order.receipt_number, status: order.status, created: status === 201, track_url: `${new URL(req.url).origin}/o/${token}` }, status);
}
