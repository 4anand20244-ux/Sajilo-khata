// src/pages/home/Hero.tsx
import {
  ArrowRight,
  Check,
  HardDriveDownload,
  Printer,
} from "lucide-react"
import { Link } from "react-router-dom"
import PharmacyCounterPreview from "./PharmacyCounterPreview"

const PROMISES = [
  { icon: HardDriveDownload, label: "Runs fully offline" },
  { icon: Printer, label: "80mm & 58mm thermal bill" },
  { icon: Check, label: "WhatsApp receipt" },
  { icon: Check, label: "One-time payment, lifetime use" },
]

export default function HeroSection() {
  return (
    <section className="bg-gradient-soft relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,oklch(0.62_0.16_155/0.15),transparent_60%)]" />
      <div className="relative mx-auto max-w-7xl px-5 py-20 sm:py-28">
        <div className="mx-auto max-w-3xl text-center">
          <div className="shadow-soft mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <HardDriveDownload className="h-3.5 w-3.5 text-success" />
            Windows desktop · runs fully offline
          </div>
          <h1 className="mt-6 text-balance font-display text-4xl leading-tight font-bold tracking-tight sm:text-6xl">
            Pharmacy billing, the way{" "}
            <span className="text-gradient">Nepali pharmacies</span> actually work
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-balance text-base text-muted-foreground sm:text-lg">
            Sell by batch and expiry, block expired medicine at the counter, keep
            the khata, print DDA-ready bills on your own thermal printer. Your
            data stays on your shop computer.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/dashboard"
              className="bg-gradient-primary shadow-glow inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:scale-[1.02]"
            >
              Start 1 month free trial <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#features"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-6 py-3 text-sm font-semibold hover:bg-muted"
            >
              See how billing works
            </a>
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            {PROMISES.map((p) => (
              <span key={p.label} className="inline-flex items-center gap-1.5">
                <p.icon className="h-3.5 w-3.5 text-success" /> {p.label}
              </span>
            ))}
          </div>
        </div>

        {/* Real bill screen — this is what the software actually prints */}
        <div className="mx-auto mt-14 max-w-5xl">
          <div className="rounded-3xl border border-border bg-card p-2 shadow-card">
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <PharmacyCounterPreview />
            </div>
          </div>
          <p className="mt-3 text-center text-[11px] text-muted-foreground">
            A working bill: batch number, expiry date and DDA number travel with
            every sale.
          </p>
        </div>
      </div>
    </section>
  )
}