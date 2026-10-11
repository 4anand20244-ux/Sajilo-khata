# Sajilo Pharmacy — `pharmacy` branch

Pharmacy edition of Sajilo Khata for Nepali pharmacy stores/shops.
Branched from `master`; **do not merge back into `master` without a real data migration**
(TypeORM `synchronize:true` auto-adds nullable columns, but old general-store rows have no batch data).

Demo seed: `npx ts-node seed-pharmacy.ts` → login `demo@sajilopharmacy.com / demo1234`.

## V1 — what changed and why

### Backend (`sajilokhata-api/src`)

| Area | Change |
|---|---|
| `shops` | + `ddaRegNo`, `pharmacistName`, `pharmacistRegNo`, `panNo` (printed on invoices). `UpdateShopDto` extended. |
| `products` | + medicine master: `genericName`, `brandName`, `strength`, `dosageForm`, `packSize` (pcs per strip; stock is always pcs), `manufacturer`, `requiresPrescription`, `schedule` (OTC/Rx), `rackLocation`. All optional → old rows keep working. Search now matches generic/brand/manufacturer; new filters `schedule`, `requiresPrescription`, `dosageForm`. |
| `medicine-batches` (NEW module) | `medicine_batches` table: `batchNo`, `mfgDate`, `expiryDate`, `quantity` (pcs), prices, `supplierName`, per shop+product. Endpoints: `POST /medicine-batches`, `GET /medicine-batches[?productId&days&expired]`, `GET /medicine-batches/near-expiry?days=`, `GET /medicine-batches/expired`, `GET /medicine-batches/stats`, `DELETE /medicine-batches/:id` (quarantine; decrements stock). |
| `sales` | **FEFO dispensing**: each sale line consumes oldest-expiring non-expired batches first; remainder falls back to unbatched (legacy) stock. **Expired batches can never be sold** (`400 BATCH_EXPIRED`). `sale_items` gains `batchNo` + `expiryDate` snapshot for the invoice. Explicit `batchNo` per line supported (validated). |
| `purchases` | Line items accept optional `batchNo/mfgDate/expiryDate`; a matching batch row is created or topped up. `purchase_items` stores the batch snapshot. |
| `dashboard` | NEW `GET /dashboard/expiry-analytics?days=90` → near-expiry/expired counts + values + top 20 rows. |
| `invoices` | A4 invoice: pharmacy header (address, DDA reg, PAN, pharmacist), per-line generic + batch/expiry, Rx safety note. Thermal receipt: DDA/pharmacist lines + batch per item. |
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
| Settings | Pharmacy tab: DDA reg, PAN, pharmacist name/reg — saved via `PATCH /shops`, shown on invoices. |
| API layer | `api/inventory.ts` (pharmacy types + multipart-safe submit), NEW `api/expiry.ts`, `lib/format.ts` gains `formatStripPcs()` + `daysUntil()`. |

## Deliberately V2 (not in this branch)

Prescription scan/upload + patient/doctor ledger, controlled-drug (narcotic) register,
purchase/expiry returns, bonus/free-qty schemes (`10+1`), SMS reminders, eSewa parity.

## Verify

```bash
# backend
cd sajilokhata-api && npx nest build   # must print no errors
# frontend
cd client && npx tsc --noEmit          # only pre-existing errors, none in new files
```

## Selling checklist (Nepal)

1. Seed demo (`seed-pharmacy.ts`) → log in → Expiry page shows near-expiry + 1 expired batch.
2. POS: add Amoxicillin (Rx) → banner appears → complete sale → invoice PDF shows DDA + pharmacist + batch/expiry.
3. Try selling the expired Azithromycin batch → blocked with clear error.
4. Pitch: DDA-ready bills, FEFO + expiry block, strip/pcs, Rx flags, Khalti subscriptions, AI assistant.
