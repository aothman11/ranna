import { hashPin, hashPosKey, newPosKey } from "@/lib/auth";
import { json, ownerOk } from "@/lib/staff";
import { getStore } from "@/lib/store";
import { isNewPin } from "@/lib/validate";

/** Body: { pin } → change staff PIN  |  { pos: "generate" } → new POS key (returned ONCE)  |  { pos: "revoke" } → disable POS access. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await ownerOk())) return json({ error: "unauthorized" }, 401);
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  const store = getStore();
  if (b.pos === "generate") {
    const key = newPosKey();
    return (await store.setCafePosKey(id, hashPosKey(key))) ? json({ ok: true, key }) : json({ error: "not_found" }, 404);
  }
  if (b.pos === "revoke") return (await store.setCafePosKey(id, null)) ? json({ ok: true }) : json({ error: "not_found" }, 404);
  if (!isNewPin(b.pin)) return json({ error: "invalid" }, 400);
  return (await store.updateCafePin(id, hashPin(b.pin))) ? json({ ok: true }) : json({ error: "not_found" }, 404);
}
