# رنّة (Ranna) — cafe order tracker MVP

Spec: `SPEC.md`. Brand name lives in `src/lib/config.ts`.

## Run locally
```bash
cp .env.example .env.local   # set APP_SECRET (16+ chars)
npm install && npm run dev
```
Without Supabase keys the app uses a local JSON file (`.data/`, dev/demo only). Demo cafe `demo`, legacy PIN `1234` (dev only; new/changed PINs must be 6 digits).
- Ring again, Served/Cancelled tabs + search, reopen, EN/AR toggle (cookie `ranna_lang`). Run `0003_rings.sql` and `0004_login_throttle.sql` too (PIN lockout shared across servers; `/api/health` shows `throttle: db` once it is in place).
- Owner console: `/owner` (set `OWNER_PASSWORD`, 12+ chars; if unset it is disabled). Add cafes, change PINs, see per-cafe numbers; the owner can open any cafe board/stats without its PIN.
- POS webhook: see `docs/POS-WEBHOOK.md` (owner console generates the per-cafe key; run `0005_pos_webhook.sql`).
- Owner console also pauses a cafe (staff, customers and POS locked out; owner still can open it) and sets the late-alert minutes. These use the existing `settings` column, no migration.
- Owner stats: `/admin/stats/<slug>` (needs the staff PIN login). Run `0002_stats.sql` too: it keeps anonymous timings for 90 days.
- Barista/cashier: `/b/demo` · Customer: opens from the per-order QR (`/o/<token>`) · Fallback: `/c/demo` (type receipt number) · Printable QR: `/admin/qr/demo`
- `npm test` (status logic, undo window, queue position) · `npm run typecheck`

## Deploy (Vercel + Supabase)
1. Create a Supabase project; run `supabase/migrations/0001_init.sql` in the SQL editor.
2. Add each cafe (multi-cafe: every cafe has its own slug, PIN, receipt numbers and QR; the customer screen shows only the Ranna brand): `node scripts/new-cafe.mjs mycafe "اسم المقهى" 123456` (PINs are 6 digits; old 4-digit PINs still work until changed in `/owner`), then run the printed SQL in Supabase.
3. Vercel env vars: `APP_SECRET` (random 32+ chars), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (server only, never `NEXT_PUBLIC_`), `CRON_SECRET`.
4. Deploy. `vercel.json` schedules a daily purge; orders are also purged opportunistically on creation.
5. Print `/admin/qr/<slug>` for the counter. Open `/b/<slug>` on the tablet.
Note: the local file store does not work on Vercel (read-only/ephemeral FS); production needs Supabase.

## Manual test checklist (real devices)
- [ ] iPhone Safari: scan QR, tap enable, lock/unlock screen, switch tabs; does the Ready beep play? Does vibration do anything (iOS Safari generally has no `navigator.vibrate`; verify)?
- [ ] Android Chrome: same; Wake Lock keeps screen on; vibration works.
- [ ] Sound audible in a loud cafe at normal volume; phone on silent switch behaviour (iOS).
- [ ] Tablet landscape + portrait with 15+ open orders: no layout break, taps stay responsive.
- [ ] Barista: new order → QR visible/scannable from ~40 cm; Ready; Undo within 30 s; Undo hidden after 30 s.
- [ ] Wrong PIN ×5 → locked 1 min. PIN session survives tablet reload.
- [ ] Airplane mode on customer phone, then restore: status catches up within ~3 s.
- [ ] Yesterday's QR shows "unknown or expired".
- [ ] Dark mode and bright-light legibility; Arabic RTL everywhere; reduced-motion respected.
- [ ] Wait-time badge turns warning (with ⚠ icon, not colour alone) after the threshold.

## Known limits
- Live updates use 3 s polling (not SSE/WebSocket/Realtime): robust on serverless, small delay. Supabase Realtime can be added later.
- Web push (spec step 6) is NOT implemented.
- Supabase adapter and SQL function are written but untested against a live project.
- PIN throttle is in-memory per server instance.
