import { posAuth } from "@/lib/pos";
import { json } from "@/lib/staff";
import { businessDate, getStore } from "@/lib/store";
import { parseReceipt } from "@/lib/validate";

/** GET /api/pos/{cafe}/orders/{receipt_number} → today's status for that receipt. */
export async function GET(req: Request, { params }: { params: Promise<{ cafe: string; receipt: string }> }) {
  const { cafe: slug, receipt } = await params;
  const a = await posAuth(req, slug);
  if ("res" in a) return a.res;
  const n = parseReceipt(receipt);
  if (!n) return json({ error: "invalid_receipt_number" }, 400);
  const o = await getStore().findByNumber(a.cafe.id, businessDate(), n);
  if (!o) return json({ error: "not_found" }, 404);
  return json({ receipt_number: o.receipt_number, status: o.status, created_at: o.created_at, ready_at: o.ready_at, delivered_at: o.delivered_at });
}
