# Ranna (رنّة): Cafe Order Tracker MVP Spec and Claude Code Prompt

Product name: Ranna (Arabic: رنّة, "a ring"). Working name only. Trademark, app store and domain availability in Saudi Arabia have not been verified.
Use "رنّة" as the visible brand in the customer UI footer ("تعمل بواسطة رنّة") and the cafe's own name as the header.

## 1. Product summary

A web app (PWA) for cafes where customers order and pay at the cashier, then wait. The customer scans a static QR code at the counter, enters the receipt number, and sees live order status on their phone. The barista marks an order "Ready" with one tap on a tablet. The customer's phone then plays a sound, vibrates where supported, and shows a "Ready" screen.

Primary user: the cafe customer. Paying customer later: the cafe owner.
Language: Arabic only (RTL). Currency and locale: Saudi Arabia.

Status of assumptions (not yet validated with real customers): that customers are bothered by waiting or by name-calling, and that a cafe will adopt this. Validate with the pilot cafe before investing beyond the MVP.

## 2. Goals and non-goals

Goals
- Customer: know when the order is ready without listening for a name.
- Barista: update status in a single tap, with no double data entry beyond the order itself.
- Zero friction for the customer: no install, no account, no sign-up.
- Works alongside the current manual flow (calling names). Customers who do not use the app are unaffected.

Non-goals for the MVP
- No POS integration, payments, loyalty, menu browsing, maps, reviews, or customer accounts.
- No big display screen (the pilot cafe only has a barista tablet). Possible later.
- No native iOS or Android apps.

## 3. Users and flows

Roles: Customer (anonymous), Barista (staff, PIN-protected), Owner/admin (later).

Customer flow
1. After paying, scans the per-order QR code shown on the cashier screen. It opens `/o/{signedOrderToken}` directly. No typing, no account.
2. Taps one "Enable alert and track my order" button (needed so the browser allows sound later).
3. Sees the tracking screen: order number, status (preparing, ready, delivered), number of orders ahead, progress steps, and a count-up timer that starts at the scan and stops when the order becomes Ready. Do not show an estimated countdown unless real prep-time data supports it.
4. When status becomes Ready: full-screen green state, sound, vibration (where supported), text "Your order is ready, please come to the counter".
5. After delivery: "Delivered" screen with a button to track another order.

Barista flow (tablet, `/b/{cafeSlug}`)
1. Opens the page, enters a 4-digit staff PIN (stored per cafe).
2. Sees two columns: Preparing and Ready.
3. Cashier taps "New order" (one tap, no typing). The app auto-generates the order number and shows a per-order QR code on screen for the customer to scan. Items and name are not required in the MVP. (Later: POS integration replaces this tap.)
4. Taps "Ready" on a card, then later "Delivered" to clear it.
5. Customers not using the app are called by name as usual (name is shown on the card).

## 4. Functional requirements

Customer app
- FR-C1: Open an order via an unguessable signed token in the QR URL, valid for today's orders only. Customers cannot list or guess other orders.
- FR-C2: Live updates via Server-Sent Events or WebSocket, with polling fallback (every 5s) if the connection drops.
- FR-C3: Show queue position = count of Preparing orders with a lower receipt number.
- FR-C4: On Ready, play a short beep and call `navigator.vibrate` inside try/catch. Audio must be unlocked by a user gesture (the "Track" tap) so it can play later.
- FR-C5: Keep the screen awake while tracking using the Screen Wake Lock API where supported, with graceful fallback.
- FR-C6: Optional web push notification opt-in (button, not forced). On iOS this only works when the PWA is added to the Home Screen, so it must never be the only notification path. Verify current platform support in the docs before relying on it.
- FR-C7: Clear error for unknown or expired receipt numbers.
- FR-C8: Arabic RTL UI, large touch targets, readable in bright cafe lighting.

Barista app
- FR-B1: PIN login, session persisted on the device.
- FR-B2: Create order with one tap; number auto-generated; per-order QR displayed. Record `scanned_at` when the customer opens the link, to compute wait time (scan to ready).
- FR-B3: One tap Preparing to Ready. One tap Ready to Delivered.
- FR-B4: Undo for the last action (a mistaken Ready tap must be reversible within 30 seconds).
- FR-B5: Works on a tablet in landscape and portrait. Must stay responsive with 15+ simultaneous orders.
- FR-B6: Show how long each order has been waiting (minutes), highlight orders waiting more than a configurable threshold.

Admin (post-MVP)
- Cafe setup, QR generation and printing, staff PINs, simple stats: average prep time, orders per hour, peak times.

## 5. Data model

- `cafes`: id, slug, name, staff_pin_hash, settings (json), created_at
- `orders`: id, cafe_id, receipt_number (int), customer_name (nullable), items_text (nullable), status (`preparing` | `ready` | `delivered` | `cancelled`), created_at, ready_at, delivered_at
- Unique constraint: (cafe_id, receipt_number, business_date).
- Purge or archive orders older than 24 hours. Do not store phone numbers or personal data in the MVP. Customer name is optional and ephemeral.

## 6. Technical approach (suggested)

- Next.js (App Router) + TypeScript, PWA manifest, RTL via `dir="rtl"` and Tailwind logical properties.
- Supabase (Postgres + Realtime) for storage and live updates, with row level security so customers can only read a single order by cafe + number and cannot list orders.
- Staff actions go through server routes protected by the PIN session.
- Hosting: Vercel.
- Accessibility: contrast AA, no information by color alone, `prefers-reduced-motion` respected.

## 7. Success criteria for the pilot

- At least 30% of customers who sit down use the tracker within the first 2 weeks (target is a guess, adjust after observing).
- Barista adds and updates an order in under 5 seconds on average.
- Fewer repeated name calls and "where is my order" questions (measure by tally during peak hour, before vs after).
- Owner wants to keep using it after the pilot.

## 8. Risks

- Barista adoption is the weakest link: if updating takes effort in peak hours, the system dies. Keep it to one tap.
- Receipt numbers at the cashier must be visible to the barista. If the cashier does not communicate the number, creating the order takes extra work. Confirm the pilot cafe's workflow.
- Customers who do not scan add no value but cause no harm; do not make the app required.
- iOS notification limits (see FR-C6).

---

## Prompt for Claude Code

Paste everything below into Claude Code in an empty repo.

```
You are building the MVP of a cafe order tracking web app called Ranna (Arabic: رنّة). Treat the name as a working name that is configurable in one place. Read the spec in SPEC.md (I will paste it below) and build it step by step. Before writing code, ask me any clarifying questions you genuinely need, then propose a short plan and wait for my approval.

Context
- Customers order and pay at the cashier, then sit down. They scan a static QR code at the counter, enter their receipt number, and see live order status on their phone. The barista marks orders Ready with one tap on a tablet.
- Arabic only, right-to-left. Mobile first for customers, tablet first for baristas.
- No customer accounts, no installs, no payments, no POS integration.

Stack (change only if you have a strong reason, and tell me why)
- Next.js App Router, TypeScript, Tailwind CSS (use logical properties for RTL), PWA manifest.
- Supabase (Postgres + Realtime). Use row level security so a customer can read one order by cafe slug + receipt number but cannot list orders. Staff writes go through server routes protected by a PIN session.
- Deploy target: Vercel.

Build in this order, committing after each step and running the app to check it:
1. Project scaffold, RTL layout, Arabic font, theme (warm coffee palette, light and dark).
2. Database schema and migrations: cafes, orders (see data model in the spec), RLS policies, a seed cafe with slug "demo".
3. Cashier/barista page /b/[cafe]: PIN login, one-tap "New order" button that auto-generates the number and shows a per-order QR, two columns (Preparing, Ready), one-tap status changes, 30-second undo, waiting-time badge.
4. Customer page /o/[token]: opens from the per-order QR (no typing), one "enable alert" button, tracking screen with progress steps, queue position, a count-up timer from scan to Ready, live updates with polling fallback.
5. Ready experience: sound unlocked by the Track tap, vibration in try/catch, Wake Lock where supported, full-screen green state.
6. Optional web push opt-in, clearly secondary. Check the current browser and iOS support in official docs before implementing, and tell me what you found.
7. QR code page /admin/qr/[cafe] that renders a printable QR pointing to /c/[cafe].
8. Tests for the order status logic and queue position, plus a manual test checklist.

Rules
- Do not invent library APIs. If unsure a function exists, check the current docs or the installed package source and tell me.
- Keep the barista UI to the fewest possible taps. Large touch targets.
- Never store personal data beyond an optional first name, and delete orders older than 24 hours.
- Do not add features outside the spec (no loyalty, menu, payments, maps, reviews).
- After each step, summarize what you did in two or three sentences and list anything you assumed.
- At the end, give me a short deployment guide and a list of things I must verify on real devices (iPhone Safari, Android Chrome, tablet).

Interactive prototype for reference: I have a single-file HTML prototype of the customer and barista screens; ask me to paste it if you want to match the visual design.
```
