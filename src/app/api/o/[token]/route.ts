import { customerView, orderFromToken } from "@/lib/customer";
import { getStore } from "@/lib/store";
import { json } from "@/lib/staff";

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const o = await orderFromToken((await params).token);
  if (!o) return json({ error: "not_found" }, 404);
  return json(await customerView(o));
}
// Records scanned_at once, on the first explicit open by a real page (not on GET, so link prefetchers don't count).
export async function POST(_: Request, { params }: { params: Promise<{ token: string }> }) {
  let o = await orderFromToken((await params).token);
  if (!o) return json({ error: "not_found" }, 404);
  if (!o.scanned_at) o = (await getStore().updateOrder(o.id, { scanned_at: new Date().toISOString() })) ?? o;
  return json(await customerView(o));
}
