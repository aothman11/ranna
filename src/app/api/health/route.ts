import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

// Setup check. Reports only whether settings exist (never their values) and a coarse DB status.
export async function GET() {
  const env = {
    APP_SECRET: (process.env.APP_SECRET ?? "").length >= 16,
    SUPABASE_URL: !!process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    CRON_SECRET: !!process.env.CRON_SECRET,
    OWNER_PASSWORD: (process.env.OWNER_PASSWORD ?? "").length >= 12,
  };
  let db = "ok", cafes: number | null = null;
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) db = "not_configured: SUPABASE_URL and/or SUPABASE_SERVICE_ROLE_KEY missing (local file store cannot work on Vercel)";
  else {
    try { cafes = (await getStore().listCafes()).length; } catch (e) {
      const m = String((e as Error).message).toLowerCase();
      db = /relation|schema cache|does not exist|could not find the table/.test(m) ? "tables_missing: run the migrations in supabase/migrations/"
        : /invalid api key|jwt|unauthorized|permission denied|forbidden/.test(m) ? "bad_key: SUPABASE_SERVICE_ROLE_KEY is wrong or not the service-role/secret key"
        : /fetch failed|enotfound|econnrefused|invalid url/.test(m) ? "unreachable: SUPABASE_URL is wrong"
        : "error: see the function logs in Vercel";
    }
  }
  let throttle = "db";
  if (db === "ok") { try { await getStore().throttleLocked("health"); } catch { throttle = "memory_only: run migration 0004_login_throttle.sql (login limits are weak until then)"; } } else throttle = "unknown";
  return Response.json({ ok: db === "ok" && env.APP_SECRET, env, db, cafes, throttle }, { headers: { "Cache-Control": "no-store" } });
}
