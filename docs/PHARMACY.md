# Sajilo Pharmacy — `pharmacy` branch

Pharmacy edition of Sajilo Khata for Nepali pharmacy stores/shops.
Branched from `master`; **do not merge back into `master` without a real data migration**
(TypeORM `synchronize:true` auto-adds nullable columns, but old general-store rows have no batch data).

Demo seed: `npx ts-node seed-pharmacy.ts` → login `demo@sajilopharmacy.com / demo1234`.
Seed includes: 11 medicines (1 expired, 2 near-expiry, 1 narcotic), demo patient
Hari Prasad Adhikari + active prescription from Dr. Ramesh Karki, and 1 supplier return.

> **Superseded on `offline`:** the AI assistant was deleted outright on the
> `offline` branch (`src/ai-assistant/` removed, dashboard insight is now the
> rule-based `DailyInsightsService`, endpoint `GET /dashboard/daily-insight`).
> The AI rows below describe this branch only. See `docs/OFFLINE.md`.

## V1 — what changed and why

### Backend (`sajilokhata-api/src`)

| Area | Change |
|---|---|
| `shops` | + `ddaRegNo`, `pharmacistName`, `pharmacistRegNo`, `panNo` (printed on invoices). `UpdateShopDto` extended. |
| `products` | + medicine master: `genericName`, `brandName`, `strength`, `dosageForm`, `packSize` (pcs per strip; stock is always pcs), `manufacturer`, `requiresPrescription`, `schedule` (OTC/Rx), `rackLocation`. All optional → old rows keep working. Search now matches generic/brand/manufacturer; new filters `schedule`, `requiresPrescription`, `dosageForm`. |
| `medicine-batches` (NEW module) | `medicine_batches` table: `batchNo`, `mfgDate`, `expiryDate`, `quantity` (pcs), prices, `supplierName`, per shop+product. Endpoints: `POST /medicine-batches`, `GET /medicine-batches[?productId&days&expired]`, `GET /medicine-batches/near-expiry?days=`, `GET /medicine-batches/expired`, `GET /medicine-batches/stats`, `DELETE /medicine-batches/:id` (quarantine; decrements stock). |
| `sales` | **FEFO dispensing**: each sale line consumes oldest-expiring non-expired batches first; remainder falls back to unbatched (legacy) stock. **Expired batches can never be sold** (`400 BATCH_EXPIRED`). `sale_items` gains `batchNo` + `expiryDate` snapshot for the invoice. Explicit `batchNo` per line supported (validated). Sale optionally links `prescription_id`. **Rx enforcement: any Rx-medicine line without a valid active prescription is rejected** with a clear DDA message. |
| `prescriptions` (NEW module) | `prescriptions` table: patient (customer FK), `doctorName`, photo/scan upload (ImageKit), `validTill`, `status` (active/expired/archived), note. Endpoints: `POST /prescriptions` (multipart), `GET /prescriptions[?customerId&status]`, `GET /prescriptions/valid[?customerId]` (POS picker), `PATCH /prescriptions/:id/status`, `DELETE /prescriptions/:id`. |
| `supplier-returns` (NEW module) | `supplier_returns`: product, batch (optional), supplier, `batchNo`, qty (pcs), `reason` (expiry/damaged/other), refund `amount` (defaults to purchase price × qty). Creating a return decrements batch + stock and logs a `supplier_return` stock movement. `GET /supplier-returns/stats` → recovered value by reason. |
| `purchases` | Line items accept optional `batchNo/mfgDate/expiryDate`; a matching batch row is created or topped up. `purchase_items` stores the batch snapshot. **NEW: `freeQty` (distributor bonus `10+1`)** — adds stock, never cost; stored as `freeQuantity`. |
| `products` | + `isNarcotic` flag (controlled medicines → DDA controlled-drug register). |
| `dashboard` | NEW `GET /dashboard/expiry-analytics?days=90` → near-expiry/expired counts + values + top 20 rows. NEW `GET /dashboard/controlled-register` (narcotic sale lines for inspection) and `GET /dashboard/doctor-sales` (revenue per prescriber). |
| `payment` | Pro plan features rewritten for pharmacy (DDA invoices, FEFO, prescriptions, returns, AI, analytics). |
| `invoices` | **Thermal-only printing** (A4/Puppeteer engine removed): 80mm receipt with pharmacy header (address, DDA reg, PAN, pharmacist), patient + doctor lines, per-line batch/expiry, totals. **Paper size selectable per shop** (`80mm`/`58mm` in Settings → receiptWidth; page width + fonts scale). Frontend prints via hidden-iframe dialog. **No-printer fallback: WhatsApp sharing** — prefilled `wa.me` text receipt (owner sends from their own WhatsApp, no API) + canvas-drawn receipt PNG via device share sheet/download (`lib/whatsapp.ts`, `WhatsAppShare`). Available right after POS billing and on every past bill (Sales → detail). |
| `ai-assistant` | System prompt re-scoped to pharmacy (FEFO, expiry, Rx safety; never dosage advice). |
| `admin` | One-line type fix (`extendShop` plan guard) — pre-existing `nest build` failure, also present on `master`. |

Stock model: `product.stock` (pcs) is the source of truth and stays additive —
batch creation adds qty, batch removal quarantines qty, sales decrement both.
Legacy products without batches sell from `product.stock` exactly as before.

### Frontend (`client/src`)

| Area | Change |
|---|---|
| Branding | Sidebar → **Sajilo Pharmacy / Pharmacy Suite**, footer version, `index.html` title, dashboard subtitle. |
| Medicines | `ProductSheet` gains generic/brand/strength/form/pack-size/rack/manufacturer/schedule/Rx section (batch/expiry live on the Expiry page, not the product form). `InventoryPage` → "Medicines": Rx + form badges, strip+pcs stock (`5 strips + 4 pcs`), generic search, OTC/Rx filter, Rx count card. |
| POS (`BillingPage`) | Product cards show generic/strength + Rx badge; cart carries Rx flag; yellow **prescription-check banner** when an Rx medicine is in the cart; pharmacy subtitle. |
| Expiry (NEW) | `/dashboard/expiry`: 30/90/180-day window, All/Expired tabs, near-expiry + expired counts/values, **Add batch** dialog (medicine + batch + dates + qty), quarantine (delete) for expired batches. Linked in sidebar + dashboard alert banner (`ExpiryAlert`). |
| Prescriptions (NEW) | `/dashboard/prescriptions`: patient + doctor + validity + photo/scan upload, archive/activate. POS: Rx in cart → **prescription picker is mandatory**; sale is blocked without a valid one. |
| Returns & DDA Reports (NEW) | `/dashboard/returns`: record supplier returns (medicine/batch/qty/reason/supplier, auto refund value), recovered-value stats, **Controlled-drug register** tab (inspection-ready), **Doctor-wise sales** tab. |
| Landing | Pharmacy copy throughout: hero, features, modules, pricing, testimonials, CTA. |
| Settings | Pharmacy tab: DDA reg, PAN, pharmacist name/reg — saved via `PATCH /shops`, shown on invoices. |
| API layer | `api/inventory.ts` (pharmacy types + multipart-safe submit), NEW `api/expiry.ts`, `api/prescriptions.ts`, `api/returns.ts`, `lib/format.ts` gains `formatStripPcs()` + `daysUntil()`. |

## Deliberately out of scope (future)

SMS refill reminders, eSewa parity (Khalti only for now), multi-outlet stock transfer.

## Verify

```bash
# backend
cd sajilokhata-api && npx nest build   # must print no errors
# frontend
cd client && npx tsc --noEmit          # only pre-existing errors, none in new files
```

## Selling checklist (Nepal)

1. Seed demo (`seed-pharmacy.ts`) → log in → Expiry page shows near-expiry + 1 expired batch + 1 supplier return.
2. POS: add Amoxicillin (Rx) without prescription → **blocked**; select Dr. Ramesh Karki's prescription → sale completes → invoice PDF shows DDA + pharmacist + batch/expiry.
3. Try selling the expired Azithromycin batch → blocked with clear error.
4. Returns tab: show recovered value + controlled register + doctor-wise revenue.
5. Pitch: DDA-ready bills, FEFO + expiry block, Rx enforcement, strip/pcs, bonus tracking, returns recovery, Khalti subscriptions, AI assistant.
