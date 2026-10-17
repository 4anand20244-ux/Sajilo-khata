// src/pages/home/Features.tsx
import {
  BarChart3,
  BookUser,
  HardDrive,
  MessageCircle,
  Package,
  Receipt,

  Search,
  Undo2,
} from "lucide-react"

const features = [
  {
    icon: Package,
    title: "Batch & expiry control",
    desc: "FEFO auto-pick, near-expiry alerts, expired sales blocked. Never let a strip rot in the shelf.",
  },
  {
    icon: Receipt,
    title: "DDA-ready billing",
    desc: "Batch, expiry, DDA registration and pharmacist name printed on every invoice. Cash, QR, bank or khata credit.",
  },
  {
    icon: BookUser,
    title: "Prescriptions & khata",
    desc: "Rx record with doctor and patient, refill history, dues ledger — replaces the paper register.",
  },
  {
    icon: BarChart3,
    title: "Expiry & margin reports",
    desc: "Stock expiring this month with its value, recovered returns, top-selling medicines, doctor-wise sales.",
  },
  {
    icon: Search,
    title: "Find it any way",
    desc: "Search by brand, generic name, strength or manufacturer — or look up the barcode with a handheld scanner or by typing it.",
  },
  {
    icon: MessageCircle,
    title: "Receipt on WhatsApp",
    desc: "Send the itemised bill to the patient's number from your own WhatsApp — no typing, no app switch.",
  },
  {
    icon: HardDrive,
    title: "Works offline",
    desc: "Runs entirely on this shop computer. No internet needed, no monthly server bill, nothing uploaded.",
  },
  {
    icon: Undo2,
    title: "Supplier returns & bonus",
    desc: "Return near-expiry batches to the distributor with a return note, and track free goods you get in stock.",
  },
  {
    icon: BookUser,
    title: "Staff with access limits",
    desc: "Give a helper the billing screen only. Stock price, reports and backups stay with the owner.",
  },
]

export default function FeaturesSection() {
  return (
    <section id="features" className="mx-auto max-w-7xl px-5 py-20">
      <div className="max-w-2xl">
        <div className="text-xs font-semibold tracking-widest text-primary uppercase">
          What you get
        </div>
        <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Pharmacy work, without the paperwork
        </h2>
        <p className="mt-3 text-muted-foreground">
          Everything here runs on your own shop computer. No login to someone
          else's server, no data leaving the counter.
        </p>
      </div>
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <div
            key={f.title}
            className="group shadow-soft rounded-2xl border border-border bg-card p-6 transition hover:-translate-y-0.5 hover:shadow-card"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <f.icon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold">
              {f.title}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
          </div>
        ))}
      </div>
    </section>
  )
}