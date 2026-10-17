# Sajilo Pharmacy — Offline Desktop Edition (.exe)

One-time pay, lifetime use, **fully offline**. The pharmacy gets a Windows
installer — no Node.js, no Postgres, no browser, no internet needed.

- App: Electron window → embedded NestJS API (`127.0.0.1:3355/api`) → local
  SQLite file (`%APPDATA%/Sajilo Pharmacy/data/sajilo-pharmacy.db`)
- Frontend is served same-origin by the API. Single PC only.
- No AI anywhere: the `ai-assistant` module was deleted outright, and the
  dashboard's "Today's insight" is computed on-device by `DailyInsightsService`
  (plain rules over sales/stock/expiry — no model, no internet).
- No Khalti/subscription: a machine-locked lifetime license key replaces it.

## For the seller (you) — first time only

```bash
# 1. Generate the license keypair (ONCE — keep the private key safe)
node tools/make-license.js genkeys --out ./seller-keys
# seller-keys/ is gitignored: NEVER commit it, NEVER ship it.

# 2. Embed the public key in the installer
copy seller-keys\license-public.pem electron\assets\license-public-key.pem
```

Back up `seller-keys/license-private.pem` somewhere safe (pen drive). If you
lose it, you cannot make keys for new buyers with the shipped installer.

## Building the installer

```bash
# From the repo root (needs Node 20+ and pnpm; internet needed at BUILD time only)
cd electron
pnpm install
node scripts/stage-offline.js   # builds API + offline client, prunes prod deps, stages wasm
pnpm dist                       # → electron/dist-installer/Sajilo Pharmacy-Setup-*.exe
```

What staging does: `nest build` → `release/api/dist`; `pnpm deploy --prod` →
`release/api/node_modules` (production deps only, zero native modules —
sql.js is WASM, bcryptjs is pure JS, so no compiler toolchain is needed);
`vite build --mode offline` → `release/client`; `sql-wasm.wasm` → `release/wasm`.
`electron/release/` and `dist-installer/` are gitignored build artifacts.

## Selling one copy

1. Buyer installs `Sajilo Pharmacy-Setup-*.exe` (per-user, **no admin rights
   needed**), opens the app, creates their pharmacy account (1 month trial starts).
2. Buyer sends you their **Machine ID** (License page → copy button).
3. You make their key:
   ```bash
   node tools/make-license.js sign --private seller-keys/license-private.pem \
     --shop "Buyer Pharmacy Name" --machine <THEIR-MACHINE-ID>
   ```
4. Buyer pastes the key on the License page → **lifetime activated**.
   Keys are locked to one computer. Reinstalls on the same PC keep working
   (data lives in `%APPDATA%`, which the uninstaller does not delete).

## Thermal printers (80mm / 58mm)

1. On the pharmacy PC, install the printer driver and set its paper size to
   match the roll. In the app: Settings → Pharmacy → **Receipt paper size**.
2. In the app: Settings → **Thermal Printer** (desktop only) → pick the printer
   → enable **silent mode** for one-click printing after each sale.
3. No printer at all? Every bill has **Send Receipt on WhatsApp** (uses the
   owner's own WhatsApp, no API needed).

## Backup & safety

- License page → **Download backup** regularly to a pen drive (owner only).
- Restore replaces all data and needs an app restart (the app offers it).
- Uninstall **keeps** `%APPDATA%/Sajilo Pharmacy` (DB + license + uploads).

## Troubleshooting

| Problem | Fix |
|---|---|
| App shows "local server did not start" | Reopen; check nothing else uses port 3355 (`SAJILO_PORT` env overrides) |
| Activation says "different computer" | Key was made for another Machine ID — re-issue with the correct one |
| "License signature invalid" | Key pasted incompletely / wrong seller keypair in installer |
| Receipt prints wrong width | Match driver paper size with Settings → Receipt paper size |
| Blank window on old PCs | Update Windows; Electron needs Win10+ |

## What is deliberately NOT in this edition

Khalti payments, multi-PC/LAN access, phone-scanner
pairing across network (single PC only), auto-updates (ship a new Setup.exe).
The `master` (SaaS) and `pharmacy` branches are untouched by all of this —
everything offline lives on the `offline` branch. It is never merged back.
