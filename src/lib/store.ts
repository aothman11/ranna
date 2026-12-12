import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { PURGE_AFTER_MS, TIMEZONE } from "./config";
import { hashPin } from "./auth";
import { MemoryThrottle } from "./throttleMemory";
import type { Order } from "./status";

export interface CafeSettings { wait_warn_min?: number; paused?: boolean }
export interface Cafe { id: string; slug: string; name: string; staff_pin_hash: string; pos_key_hash?: string | null; settings: CafeSettings }

export interface StatRow { business_date: string; created_at: string; scanned_at: string | null; ready_at: string | null; status: string }
export const STATS_RETENTION_DAYS = 90;

export interface Store {
  getCafeById(id: string): Promise<Cafe | null>;
  updateCafeSettings(id: string, patch: Partial<CafeSettings>): Promise<boolean>;
  /** Create with an externally supplied receipt number (POS). Race-safe: if it already exists, returns the existing order. */
  createOrderWithNumber(cafeId: string, businessDate: string, receipt: number, name: string | null): Promise<Order>;
  setCafePosKey(id: string, keyHash: string | null): Promise<boolean>;
  throttleLocked(key: string): Promise<boolean>;
  throttleFail(key: string, max: number, lockSec: number): Promise<void>;
  throttleClear(key: string): Promise<void>;
  listCafes(): Promise<Cafe[]>;
  createCafe(c: { slug: string; name: string; staff_pin_hash: string }): Promise<Cafe>;
  updateCafePin(id: string, staff_pin_hash: string): Promise<boolean>;
  /** Anonymous timing rows (no names/items): live orders + archived ones, since a business date. */
  statRows(cafeId: string, sinceDate: string): Promise<StatRow[]>;
  getCafeBySlug(slug: string): Promise<Cafe | null>;
  getOrder(id: string): Promise<Order | null>;
  listOrders(cafeId: string, businessDate: string): Promise<Order[]>;
  createOrder(cafeId: string, businessDate: string, extra?: { customer_name?: string | null }): Promise<Order>;
  updateOrder(id: string, patch: Partial<Order>): Promise<Order | null>;
  findByNumber(cafeId: string, businessDate: string, n: number): Promise<Order | null>;
  purge(): Promise<number>;
}

export const businessDate = (d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(d); // YYYY-MM-DD

// ---------- local JSON file store (dev / demo only; not for Vercel) ----------
const FILE = path.join(process.cwd(), ".data", "db.json");
interface Db { cafes: Cafe[]; orders: Order[]; archive?: (StatRow & { cafe_id: string })[] }
let queue: Promise<unknown> = Promise.resolve();
const serial = <T,>(fn: () => Promise<T>): Promise<T> => { const r = queue.then(fn, fn); queue = r.catch(() => {}); return r; };

async function load(): Promise<Db> {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")); } catch {
    const db: Db = { cafes: [{ id: "cafe-demo", slug: "demo", name: "مقهى تجريبي", staff_pin_hash: hashPin("1234"), settings: { wait_warn_min: 8 } }], orders: [] };
    await save(db); return db;
  }
}
async function save(db: Db) { await fs.mkdir(path.dirname(FILE), { recursive: true }); await fs.writeFile(FILE, JSON.stringify(db)); }

const devThrottle = new MemoryThrottle();
const fileStore: Store = {
  getCafeById: (id) => serial(async () => (await load()).cafes.find((c) => c.id === id) ?? null),
  updateCafeSettings: (id, patch) => serial(async () => { const db = await load(); const c = db.cafes.find((x) => x.id === id); if (!c) return false; c.settings = { ...c.settings, ...patch }; await save(db); return true; }),
  createOrderWithNumber: (cafeId, bd, n, name) => serial(async () => {
    const db = await load();
    const ex = db.orders.find((o) => o.cafe_id === cafeId && o.business_date === bd && o.receipt_number === n);
    if (ex) return ex;
    const o: Order = { id: randomUUID(), cafe_id: cafeId, receipt_number: n, business_date: bd, customer_name: name, items_text: null, status: "preparing", prev_status: null, created_at: new Date().toISOString(), scanned_at: null, ready_at: null, delivered_at: null, last_action_at: null, rings: 0 };
    db.orders.push(o); await save(db); return o;
  }),
  setCafePosKey: (id, h) => serial(async () => { const db = await load(); const c = db.cafes.find((x) => x.id === id); if (!c) return false; c.pos_key_hash = h; await save(db); return true; }),
  throttleLocked: async (k) => devThrottle.locked(k),
  throttleFail: async (k, m, l) => devThrottle.fail(k, m, l),
  throttleClear: async (k) => devThrottle.clear(k),
  listCafes: () => serial(async () => (await load()).cafes),
  createCafe: (c) => serial(async () => {
    const db = await load(); const cafe: Cafe = { id: randomUUID(), ...c, settings: { wait_warn_min: 8 } };
    db.cafes.push(cafe); await save(db); return cafe;
  }),
  updateCafePin: (id, h) => serial(async () => { const db = await load(); const c = db.cafes.find((x) => x.id === id); if (!c) return false; c.staff_pin_hash = h; await save(db); return true; }),
  getCafeBySlug: (slug) => serial(async () => (await load()).cafes.find((c) => c.slug === slug) ?? null),
  getOrder: (id) => serial(async () => (await load()).orders.find((o) => o.id === id) ?? null),
  listOrders: (cafeId, bd) => serial(async () => (await load()).orders.filter((o) => o.cafe_id === cafeId && o.business_date === bd)),
  createOrder: (cafeId, bd, extra) => serial(async () => {
    const db = await load();
    const n = Math.max(0, ...db.orders.filter((o) => o.cafe_id === cafeId && o.business_date === bd).map((o) => o.receipt_number)) + 1;
    const o: Order = { id: randomUUID(), cafe_id: cafeId, receipt_number: n, business_date: bd, customer_name: extra?.customer_name ?? null, items_text: null, status: "preparing", prev_status: null, created_at: new Date().toISOString(), scanned_at: null, ready_at: null, delivered_at: null, last_action_at: null, rings: 0 };
    db.orders.push(o); await save(db); return o;
  }),
  updateOrder: (id, patch) => serial(async () => {
    const db = await load(); const i = db.orders.findIndex((o) => o.id === id);
    if (i < 0) return null; db.orders[i] = { ...db.orders[i], ...patch }; await save(db); return db.orders[i];
  }),
  findByNumber: (cafeId, bd, n) => serial(async () => (await load()).orders.find((o) => o.cafe_id === cafeId && o.business_date === bd && o.receipt_number === n) ?? null),
  statRows: (cafeId, since) => serial(async () => {
    const db = await load();
    return [...(db.archive ?? []).filter((r) => r.cafe_id === cafeId), ...db.orders.filter((o) => o.cafe_id === cafeId)]
      .filter((r) => r.business_date >= since)
      .map((r) => ({ business_date: r.business_date, created_at: r.created_at, scanned_at: r.scanned_at, ready_at: r.ready_at, status: r.status }));
  }),
  purge: () => serial(async () => {
    const db = await load(); const cut = Date.now() - PURGE_AFTER_MS;
    const old = db.orders.filter((o) => new Date(o.created_at).getTime() <= cut);
    db.archive = [...(db.archive ?? []), ...old.map((o) => ({ cafe_id: o.cafe_id, business_date: o.business_date, created_at: o.created_at, scanned_at: o.scanned_at, ready_at: o.ready_at, status: o.status }))]
      .filter((r) => Date.now() - new Date(r.created_at).getTime() < STATS_RETENTION_DAYS * 86400_000);
    db.orders = db.orders.filter((o) => new Date(o.created_at).getTime() > cut); await save(db); return old.length;
  }),
};

// ---------- Supabase store (service-role key, server only). UNTESTED against a live project. ----------
function supabaseStore(url: string, key: string): Store {
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const ok = <T,>(r: { data: T | null; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data; };
  return {
    getCafeById: async (id) => ok(await sb.from("cafes").select("*").eq("id", id).maybeSingle()) as Cafe | null,
    updateCafeSettings: async (id, patch) => {
      const cur = ok(await sb.from("cafes").select("settings").eq("id", id).maybeSingle()) as { settings: CafeSettings } | null;
      if (!cur) return false;
      const r = await sb.from("cafes").update({ settings: { ...cur.settings, ...patch } }).eq("id", id).select("id");
      if (r.error) throw new Error(r.error.message); return (r.data?.length ?? 0) > 0;
    },
    createOrderWithNumber: async (cafeId, bd, n, name) => ok(await sb.rpc("create_order_with_number", { p_cafe: cafeId, p_date: bd, p_number: n, p_name: name })) as unknown as Order,
    setCafePosKey: async (id, h) => { const r = await sb.from("cafes").update({ pos_key_hash: h }).eq("id", id).select("id"); if (r.error) throw new Error(r.error.message); return (r.data?.length ?? 0) > 0; },
    throttleLocked: async (key) => Boolean(ok(await sb.rpc("throttle_locked", { p_key: key }))),
    throttleFail: async (key, max, lockSec) => { ok(await sb.rpc("throttle_fail", { p_key: key, p_max: max, p_lock_s: lockSec })); },
    throttleClear: async (key) => { const r = await sb.from("login_throttle").delete().eq("key", key); if (r.error) throw new Error(r.error.message); },
    listCafes: async () => (ok(await sb.from("cafes").select("*").order("created_at")) ?? []) as Cafe[],
    createCafe: async (c) => ok(await sb.from("cafes").insert(c).select().single()) as Cafe,
    updateCafePin: async (id, h) => { const r = await sb.from("cafes").update({ staff_pin_hash: h }).eq("id", id).select("id"); if (r.error) throw new Error(r.error.message); return (r.data?.length ?? 0) > 0; },
    getCafeBySlug: async (slug) => ok(await sb.from("cafes").select("*").eq("slug", slug).maybeSingle()) as Cafe | null,
    getOrder: async (id) => ok(await sb.from("orders").select("*").eq("id", id).maybeSingle()) as Order | null,
    listOrders: async (cafeId, bd) => (ok(await sb.from("orders").select("*").eq("cafe_id", cafeId).eq("business_date", bd).order("receipt_number")) ?? []) as Order[],
    createOrder: async (cafeId, bd, extra) => {
      // Atomic number allocation + insert happens in the SQL function create_order (see migration).
      const r = await sb.rpc("create_order", { p_cafe: cafeId, p_date: bd, p_name: extra?.customer_name ?? null });
      return ok(r) as unknown as Order;
    },
    updateOrder: async (id, patch) => ok(await sb.from("orders").update(patch).eq("id", id).select().maybeSingle()) as Order | null,
    findByNumber: async (cafeId, bd, n) => ok(await sb.from("orders").select("*").eq("cafe_id", cafeId).eq("business_date", bd).eq("receipt_number", n).maybeSingle()) as Order | null,
    // purge_orders() (migration 0002) copies anonymous timings to order_stats, then deletes the orders.
    purge: async () => { const r = await sb.rpc("purge_orders", { p_cutoff: new Date(Date.now() - PURGE_AFTER_MS).toISOString() }); if (r.error) throw new Error(r.error.message); return Number(r.data ?? 0); },
    statRows: async (cafeId, since) => {
      const cols = "business_date,created_at,scanned_at,ready_at,status";
      const [a, b] = await Promise.all([
        sb.from("order_stats").select(cols).eq("cafe_id", cafeId).gte("business_date", since),
        sb.from("orders").select(cols).eq("cafe_id", cafeId).gte("business_date", since),
      ]);
      return [...(ok(a) ?? []), ...(ok(b) ?? [])] as StatRow[];
    },
  };
}

const g = globalThis as unknown as { __store?: Store };
export function getStore(): Store {
  if (!g.__store) {
    const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    g.__store = url && key ? supabaseStore(url, key) : fileStore;
  }
  return g.__store;
}
