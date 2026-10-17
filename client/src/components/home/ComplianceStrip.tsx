// src/pages/home/ComplianceStrip.tsx
// Replaces the old (fabricated) "12,000+ shops / 99.9% uptime" stat bar.
// Every line here is a rule the software actually enforces, not a metric.
import { Check } from "lucide-react"

const checks = [
  {
    title: "Batch & expiry on every bill",
    desc: "Each line prints the batch number and expiry date it was sold from.",
  },
  {
    title: "Expired stock cannot be sold",
    desc: "Expired and out-of-stock batches are blocked at the billing screen.",
  },
  {
    title: "Rx needs a prescription",
    desc: "Schedule H/X medicines require a prescription record before billing.",
  },
  {
    title: "Controlled drug register",
    desc: "Narcotic & controlled sales are logged separately for inspection.",
  },
  {
    title: "DDA number & pharmacist name",
    desc: "Shop registration and dispensing pharmacist printed on the invoice.",
  },
  {
    title: "Supplier returns & bonus",
    desc: "Return near-expiry batches to the distributor and track free goods.",
  },
]

export default function ComplianceStrip() {
  return (
    <section className="border-y border-border bg-card">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:py-20">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold tracking-widest text-primary uppercase">
            Counter discipline
          </div>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Ready when the drug inspector asks
          </h2>
          <p className="mt-3 text-muted-foreground">
            Records that used to live in a paper register are captured as you
            bill, so an inspection is a filter search — not a panic.
          </p>
        </div>
        <div className="mt-12 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {checks.map((c) => (
            <div
              key={c.title}
              className="flex gap-3 border-l-2 border-success/40 pl-4"
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success/10">
                <Check className="h-3.5 w-3.5 text-success" />
              </span>
              <div>
                <h3 className="text-[15px] font-semibold text-foreground">
                  {c.title}
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  {c.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}