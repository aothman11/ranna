import { getStore } from "@/lib/store";
import { json } from "@/lib/staff";

export async function GET(req: Request) {
  const s = process.env.CRON_SECRET;
  if (!s || req.headers.get("authorization") !== `Bearer ${s}`) return json({ error: "unauthorized" }, 401);
  return json({ purged: await getStore().purge() });
}
