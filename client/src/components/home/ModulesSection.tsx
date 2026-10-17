// src/pages/home/Modules.tsx
import {
  BarChart3,
  BookUser,
  Package,
  Printer,
  Receipt,
  Undo2,
} from "lucide-react"

const modules = [
  {
    name: "Medicines & batches",
    Icon: Package,
    desc: "Generic name, strength, strip/pcs packing, batch number and expiry for every item you stock.",
  },
  {
    name: "Billing counter",
    Icon: Receipt,
    desc: "Fast search by name, generic or strength, FEFO batch pick, discount, khata credit and DDA invoice.",
  },
  {
    name: "Prescriptions",
    Icon: BookUser,
    desc: "Rx record per sale with doctor name, dosage and patient — required before selling Rx items.",
  },
  {
    name: "Expiry control",
    Icon: BarChart3,
    desc: "What expires this month, what it is worth, and which supplier it came from.",
  },
  {
    name: "Supplier returns",
    Icon: Undo2,
    desc: "Return near-expiry batches to the distributor, with the return recorded against the purchase.",
  },
  {
    name: "Thermal printing",
    Icon: Printer,
    desc: "80mm or 58mm paper. Print silently while you bill, or share the receipt on WhatsApp.",
  },
] as const

export default function ModulesSection() {
  return (
    <section id="modules" className="border-y border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-5 py-20">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold tracking-widest text-primary uppercase">
            Inside the app
          </div>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Six screens that cover the whole shop
          </h2>
          <p className="mt-3 text-muted-foreground">
            Stock in, bill out, and everything the drug regulator asks for — in
            one program that starts in a few seconds.
          </p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map(({ name, Icon, desc }) => (
            <div
              key={name}
              className="shadow-soft rounded-2xl border border-border bg-card p-5"
            >
              <Icon className="h-5 w-5 text-primary" />
              <div className="mt-3 text-sm font-semibold text-foreground">
                {name}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}