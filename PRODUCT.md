# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Cafe customer (primary).** Orders and pays at the cashier, then sits down or stands nearby with their phone for a few minutes. Job: know the moment the order is ready without listening for a name. Arabic first (Saudi Arabia); some English. On their own phone, no install, no account. Bright cafe light, often one-handed, often noisy.
- **Barista / cashier.** Works a tablet on the counter at speed in peak hours. Job: add an order and mark Ready / Delivered with one tap each; see what is late. Large touch targets, glanceable from a distance.
- **Cafe owner / platform owner (paying customer).** Manages one or several cafes, watches numbers, controls access.

## Product Purpose
A web app (PWA) that replaces shouting names at the counter. The customer scans a QR, taps once to enable alerts, and the phone rings when the order is ready. Success: customers who use it stop asking "where is my order"; baristas update in under 5 seconds; the cafe wants to keep it after the pilot.

## Positioning
A competitor already exists (Bijri / بيجري, a "mobile pager" with POS integrations). Ranna's differences that a neighbor could not copy overnight: a waiting experience that is pleasant (alerts, "you're next", a waiting game, honest timers), a per-cafe owner console, and per-order QR with no typing. Inferred: not confirmed with the user beyond them wanting it to be "better than" the competitor.

## Operating Context
Cashier takes payment, barista works from a tablet board, customer scans a per-order QR (or types the receipt number on a counter page). Alerts: sound (unlocked by the Track tap), vibration where supported, screen wake lock. Live status by 3-second polling. Optional POS webhook creates orders with the POS receipt number. Hosted on Vercel with Supabase.

## Capabilities and Constraints
- Arabic RTL default, English LTR toggle (cookie). Light and dark follow the system.
- The visible brand is the app name only (رنّة / Ranna). The cafe name is never shown on customer or barista screens (user decision).
- No customer accounts, payments, loyalty, menu, maps, reviews. No personal data beyond an optional first name; orders deleted after 24 hours.
- Must keep working behavior and the existing test suite. Sound must never be the only signal; web push is not built.
- Waiting game (user decision): bean catch, optional, stops the moment the order is Ready, best score stored only on the customer's own phone.

## Brand Commitments
- Name: رنّة (Ranna), meaning "a ring". Working name; trademark/domain not verified.
- Footer: "تعمل بواسطة رنّة".
- The user is dissatisfied with the current plain brown look and wants a more distinctive, inspiring design with stronger animation.

## Evidence on Hand
- Working app with screens at src/app/o/[token] (customer), src/app/b/[cafe] (barista), src/app/owner, src/app/admin.
- No logo beyond the placeholder cup/bell SVGs. No customer testimonials or pilot data yet; do not invent any.

## Product Principles
1. The alert is the product: the waiting experience must never compromise or delay the ring.
2. One tap for the barista; speed beats decoration on the board.
3. Delight the waiting customer, calmly: playful where they have time, quiet where they need to act.
4. Arabic is the primary language, not a translation.
5. Honest numbers only: no fake estimates.

## Accessibility & Inclusion
Contrast AA, targets at least 44px (larger on the board), no information by color alone, prefers-reduced-motion respected, RTL/LTR correct, readable in bright light.
