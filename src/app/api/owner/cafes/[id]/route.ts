import { hashPin, hashPosKey, newPosKey } from "@/lib/auth";
import { json, ownerOk } from "@/lib/staff";
import { getStore } from "@/lib/store";
import { isNewPin } from "@/lib/validate";

/** Body: { warn?, paused? } → cafe settings  |  { pin } → change staff PIN  |  { pos: "generate" } → new POS key (returned ONCE)  |  { pos: "revoke" } → disable POS access. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await ownerOk())) return json({ error: "unauthorized" }, 401);
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  const store = getStore();
  try {
  if (Number.isInteger(b.warn) || typeof b.paused === "boolean") {
    if (b.warn !== undefined && !(Number.isInteger(b.warn) && b.warn >= 1 && b.warn <= 120)) return json({ error: "invalid" }, 400);
    const patch: { wait_warn_min?: number; paused?: boolean } = {};
    if (b.warn !== undefined) patch.wait_warn_min = b.warn;
    if (typeof b.paused === "boolean") patch.paused = b.paused;
    return (await store.updateCafeSettings(id, patch)) ? json({ ok: true }) : json({ error: "not_found" }, 404);
  }
  if (b.pos === "generate") {
    const key = newPosKey();
    return (await store.setCafePosKey(id, hashPosKey(key))) ? json({ ok: true, key }) : json({ error: "not_found" }, 404);
  }
  if (b.pos === "revoke") return (await store.setCafePosKey(id, null)) ? json({ ok: true }) : json({ error: "not_found" }, 404);
  if (!isNewPin(b.pin)) return json({ error: "invalid" }, 400);
  return (await store.updateCafePin(id, hashPin(b.pin))) ? json({ ok: true }) : json({ error: "not_found" }, 404);
  } catch (e) {
    // e.g. migration 0005 (pos_key_hash column) not applied yet
    return json({ error: /pos_key_hash|column|schema cache/i.test(String((e as Error).message)) ? "setup_needed" : "server_error" }, 500);
  }
}
