import { hashPin } from "@/lib/auth";
import { json, ownerOk } from "@/lib/staff";
import { getStore } from "@/lib/store";
import { isNewPin } from "@/lib/validate";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await ownerOk())) return json({ error: "unauthorized" }, 401);
  const { pin } = await req.json().catch(() => ({}));
  if (!isNewPin(pin)) return json({ error: "invalid" }, 400);
  const ok = await getStore().updateCafePin((await params).id, hashPin(pin));
  return ok ? json({ ok: true }) : json({ error: "not_found" }, 404);
}
