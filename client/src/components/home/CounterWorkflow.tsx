// src/pages/home/CounterWorkflow.tsx
// Replaces the old testimonials section. The testimonials there were invented,
// so this shows the actual counter workflow instead: purchase → bill → report.
import {
  ArrowRight,
  FileText,
  PackageCheck,
  Printer,
  Undo2,
} from "lucide-react"

const steps = [
  {
    icon: PackageCheck,
    title: "Receive stock",
    desc: "Enter the batch number and expiry from the distributor's bill. Stock splits into batches automatically.",
  },
  {
    icon: FileText,
    title: "Bill at the counter",
    desc: "Search by name, generic, strength or rack — or pick straight from stock. The app sells the batch that expires first.",
  },
  {
    icon: Printer,
    title: "Print & send",
    desc: "Print the bill on your thermal printer, or share it to the patient on WhatsApp without typing a message.",
  },
  {
    icon: Undo2,
    title: "Return before it's dead stock",
    desc: "Near-expiry lots show up in one list with their value, so you can return them to the supplier in time.",
  },
]

export default function CounterWorkflow() {
  return (
    <section id="workflow" className="mx-auto max-w-7xl px-5 py-20">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start">
        <div className="lg:sticky lg:top-24">
          <div className="text-xs font-semibold tracking-widest text-primary uppercase">
            A day at the counter
          </div>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Four things you do anyway — now recorded
          </h2>
          <p className="mt-3 text-muted-foreground">
            You already check batch expiry when you hand over a strip. Sajilo
            Pharmacy just writes it down, keeps the patient's khata, and gives
            you the report at month end.
          </p>
          <div className="mt-6 rounded-2xl border border-border bg-muted/40 p-4 text-sm">
            <div className="font-semibold text-foreground">
              No monthly bill, no internet, no data leaving the shop
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              The whole database is one file on this computer. Take a backup to
              a pen drive whenever you want.
            </p>
          </div>
        </div>

        <ol className="space-y-3">
          {steps.map(({ icon: Icon, title, desc }, i) => (
            <li
              key={title}
              className="shadow-soft flex gap-4 rounded-2xl border border-border bg-card p-5"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-primary">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-sm font-semibold text-foreground">
                    {title}
                  </h3>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {desc}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}