import { applyAction, type Action } from "@/lib/status";
import { getStore } from "@/lib/store";
import { json, staffCafe } from "@/lib/staff";

export async function POST(req: Request, { params }: { params: Promise<{ cafe: string; id: string }> }) {
  const { cafe: slug, id } = await params;
  const cafe = await staffCafe(slug);
  if (!cafe) return json({ error: "unauthorized" }, 401);
  const { action } = await req.json().catch(() => ({ action: "" }));
  if (!["ready", "delivered", "undo", "cancel", "ring", "reopen"].includes(action)) return json({ error: "bad_action" }, 400);
  const store = getStore();
  const o = await store.getOrder(id);
  if (!o || o.cafe_id !== cafe.id) return json({ error: "not_found" }, 404);
  const r = applyAction(o, action as Action, new Date());
  if ("error" in r) return json({ error: r.error }, 409);
  return json(await store.updateOrder(id, r.patch));
}
