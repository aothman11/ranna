import { makeToken } from "@/lib/auth";
import { businessDate, getStore } from "@/lib/store";
import { json, staffCafe } from "@/lib/staff";
import { DEFAULT_WAIT_WARN_MIN } from "@/lib/config";

const view = (o: import("@/lib/status").Order) => ({ ...o, token: makeToken({ o: o.id, d: o.business_date }) });

export async function GET(_: Request, { params }: { params: Promise<{ cafe: string }> }) {
  const cafe = await staffCafe((await params).cafe);
  if (!cafe) return json({ error: "unauthorized" }, 401);
  const orders = await getStore().listOrders(cafe.id, businessDate());
  return json({ cafe: { name: cafe.name, warn: cafe.settings.wait_warn_min ?? DEFAULT_WAIT_WARN_MIN }, now: new Date().toISOString(), orders: orders.filter((o) => o.status === "preparing" || o.status === "ready").map(view) });
}

export async function POST(req: Request, { params }: { params: Promise<{ cafe: string }> }) {
  const cafe = await staffCafe((await params).cafe);
  if (!cafe) return json({ error: "unauthorized" }, 401);
  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 20) : null;
  const store = getStore();
  void store.purge().catch(() => {});
  const o = await store.createOrder(cafe.id, businessDate(), { customer_name: name });
  return json(view(o), 201);
}
