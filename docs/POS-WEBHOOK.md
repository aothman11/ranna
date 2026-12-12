# POS webhook (generic)

Lets any POS, or a tool such as Zapier / Make / n8n, create a tracked order the moment a sale is paid, using the **receipt number printed on the customer's receipt**. No cashier tap needed.

## 1. Get a key
Owner console → `/owner` → the cafe's card → **POS integration → Generate key**. Copy it immediately: it is shown once and only its hash is stored. "New key" replaces the old one; "Disable" turns the integration off.

## 2. Create an order
```
POST https://<your-domain>/api/pos/<cafe-slug>/orders
Authorization: Bearer <key>          (or:  X-API-Key: <key>)
Content-Type: application/json

{ "receipt_number": 100234, "customer_name": "Sara" }
```
- `receipt_number` (optional): positive integer up to 2,147,483,647, as a number or digit string. Omit it to auto-number.
- `customer_name` (optional): first name only, max 20 characters. Do not send phone numbers or other personal data.
- **Idempotent per cafe + receipt number + day.** A retry returns the existing order (HTTP 200, `"created": false`) instead of a duplicate. Safe to retry on timeouts.

Response (201 new, 200 existing):
```json
{ "order_id": "…", "receipt_number": 100234, "status": "preparing", "created": true,
  "track_url": "https://<your-domain>/o/<signed-token>" }
```
`track_url` is the customer's personal tracking link. If your receipt template can print a QR from a webhook response value, print it. If not, customers can open `https://<your-domain>/c/<cafe-slug>` (the counter QR) and type the receipt number.

## 3. Check status (optional)
`GET /api/pos/<cafe-slug>/orders/<receipt_number>` → `{ receipt_number, status, created_at, ready_at, delivered_at }`

## Errors
| HTTP | Meaning |
|---|---|
| 400 | Invalid JSON or `invalid_receipt_number` |
| 401 | Missing/wrong key, unknown cafe, or integration disabled (all look the same on purpose) |
| 404 | Receipt not found today (status endpoint) |
| 429 | Too many failed authentications; wait ~15 minutes |

## Example
```bash
curl -X POST "https://<your-domain>/api/pos/mycafe/orders" \
  -H "Authorization: Bearer $POS_KEY" -H "Content-Type: application/json" \
  -d '{"receipt_number": 100234}'
```

## Limits to know
- Orders are matched per **business day (Asia/Riyadh)**.
- The customer queue position counts waiting orders with a **lower receipt number**. If your POS numbers are not increasing (several registers with separate counters), "orders ahead" can be inaccurate.
- Marking an order Ready/Delivered is still done on the barista board. Cancellations/refunds in the POS are not sent yet.
- Needs migration `0005_pos_webhook.sql`.
