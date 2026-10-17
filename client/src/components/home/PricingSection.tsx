// src/pages/home/Pricing.tsx
// The desktop edition is sold as a one-time lifetime licence on a single
// computer — not a subscription. Keep this section in sync with
// docs/OFFLINE.md (trial length, machine lock) when selling.
import { Check } from "lucide-react"
import { Link } from "react-router-dom"

const included = [
  "1 month free trial, full features, no card needed",
  "Lifetime use on this computer — no monthly payment",
  "All modules: batches, expiry, Rx, khata, returns, reports",
  "80mm & 58mm thermal bill printing",
  "WhatsApp receipts and thermal bills",
  "Staff accounts with owner-only reports and backups",
  "Backup and restore to a file you keep yourself",
  "Works with no internet connection",
]

export default function PricingSection() {
  return (
    <section id="pricing" className="border-y border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-5 py-20">
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <div className="text-xs font-semibold tracking-widest text-primary uppercase">
              Pricing
            </div>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Buy once. Use it as long as the shop runs.
            </h2>
            <p className="mt-3 text-muted-foreground">
              There is no subscription and no per-bill charge. You activate the
              licence on this computer once, and the software keeps working
              whether or not you are connected to anything.
            </p>
            <ul className="mt-6 space-y-2.5 rounded-2xl border border-border bg-card p-5 text-sm">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>
                  <strong className="font-semibold">A full month free</strong> before
                  you pay anything.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>
                  Licence is tied to{" "}
                  <strong className="font-semibold">this computer</strong>. Copying
                  the installer to another PC needs its own licence.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>
                  Your medicine data is a file you can back up and restore
                  yourself.
                </span>
              </li>
            </ul>
          </div>

          <div className="shadow-card rounded-3xl border border-border bg-card p-8">
            <div className="font-display text-lg font-semibold text-foreground">
              Lifetime licence
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              One computer · full features · no renewal
            </p>
            <div className="mt-5 border-t border-border pt-5">
              <ul className="space-y-2.5">
                {included.map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-2 text-sm text-muted-foreground"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <Link
              to="/dashboard"
              className="bg-gradient-primary shadow-glow mt-7 block w-full rounded-xl px-4 py-3 text-center text-sm font-semibold text-primary-foreground transition hover:scale-[1.01]"
            >
              Start the free trial
            </Link>
            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              Activation happens on the License screen after you register your shop.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}