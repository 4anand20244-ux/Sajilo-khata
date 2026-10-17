// src/pages/home/PharmacyCounterPreview.tsx
// Illustrative product mock shown on the landing page. Every field on this
// screen is real — the app prints exactly these on its bills.
import { Printer } from "lucide-react"

type Row = {
  name: string
  generic: string
  batch: string
  expiry: string
  qty: string
  rate: string
  amount: string
  tag?: "rx" | "otc" | "near"
  fefo?: boolean
}

const rows: Row[] = [
  {
    name: "Amoxicillin 500mg",
    generic: "Amoxicillin · capsule",
    batch: "AMX-2310",
    expiry: "11/2027",
    qty: "2 strip",
    rate: "Rs 96.00",
    amount: "Rs 192.00",
    tag: "rx",
    fefo: true,
  },
  {
    name: "Paracetamol 500mg",
    generic: "Paracetamol · tablet",
    batch: "PCT-2401",
    expiry: "03/2028",
    qty: "10 strip",
    rate: "Rs 20.00",
    amount: "Rs 200.00",
    tag: "otc",
  },
  {
    name: "Cetirizine 10mg",
    generic: "Cetirizine · tablet",
    batch: "CTZ-2405",
    expiry: "08/2026",
    qty: "1 strip",
    rate: "Rs 32.00",
    amount: "Rs 32.00",
    tag: "near",
  },
]

function Tag({ kind }: { kind: Row["tag"] }) {
  if (kind === "rx")
    return (
      <span className="rounded-full bg-destructive px-1.5 py-px text-[10px] font-bold text-white">
        Rx
      </span>
    )
  if (kind === "near")
    return (
      <span className="rounded-full border border-warning/50 bg-warning/10 px-1.5 py-px text-[10px] font-bold text-warning-foreground">
        Expiring
      </span>
    )
  return (
    <span className="rounded-full border border-success/40 bg-success/10 px-1.5 py-px text-[10px] font-bold text-success">
      OTC
    </span>
  )
}

export default function PharmacyCounterPreview() {
  return (
    <div className="font-sans">
      {/* Bill header */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-5 py-3.5">
        <div>
          <div className="text-sm font-semibold text-foreground">Sharma Pharmacy</div>
          <div className="text-[11px] text-muted-foreground">
            DDA Reg. 1234/2079 · New Road, Lalitpur
          </div>
        </div>
        <div className="ml-auto text-right">
          <div className="text-xs font-semibold text-foreground">Bill #1042</div>
          <div className="text-[11px] text-muted-foreground">
            Cashier: Suresh · Cash
          </div>
        </div>
      </div>

      {/* Line items */}
      <div>
        {rows.map((r) => (
          <div
            key={r.name}
            className="grid grid-cols-12 items-center gap-2 border-b border-border/70 px-5 py-3 last:border-b-0"
          >
            <div className="col-span-12 sm:col-span-5">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[13px] font-medium text-foreground">
                  {r.name}
                </span>
                {r.tag && <Tag kind={r.tag} />}
              </div>
              <div className="truncate text-[11px] text-muted-foreground">
                {r.generic}
              </div>
            </div>
            <div className="col-span-4 text-[11px] text-muted-foreground sm:col-span-3">
              <div>
                Batch {r.batch} · Exp {r.expiry}
              </div>
              {r.fefo && (
                <span className="font-medium text-primary">
                  FEFO — earliest expiry picked
                </span>
              )}
            </div>
            <div className="col-span-3 text-right text-[13px] text-foreground">
              {r.qty}
            </div>
            <div className="col-span-3 text-right text-[13px] text-muted-foreground">
              {r.rate}
            </div>
            <div className="col-span-2 text-right text-[13px] font-semibold text-foreground">
              {r.amount}
            </div>
          </div>
        ))}
      </div>

      {/* Totals + print */}
      <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-2 bg-muted/40 px-5 py-3.5 text-[13px]">
        <span className="text-muted-foreground">Subtotal</span>
        <span className="text-foreground">Rs 424.00</span>
        <span className="text-muted-foreground">Discount</span>
        <span className="text-foreground">Rs 0.00</span>
        <span className="font-semibold text-foreground">Grand total</span>
        <span className="font-display text-base font-bold text-foreground">
          Rs 424.00
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
          <Printer className="h-3 w-3" />
          80mm thermal
        </span>
      </div>
    </div>
  )
}