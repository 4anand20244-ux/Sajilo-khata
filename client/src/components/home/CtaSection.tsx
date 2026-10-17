// src/pages/home/CTA.tsx
import { ArrowRight, HardDriveDownload } from "lucide-react"
import { Link } from "react-router-dom"

export default function CTASection() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-20">
      <div className="bg-gradient-primary shadow-glow relative overflow-hidden rounded-3xl p-10 text-center sm:p-16">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,oklch(1_0_0/0.2),transparent_50%)]" />
        <div className="relative">
          <h2 className="mx-auto max-w-2xl font-display text-3xl leading-tight font-bold tracking-tight text-primary-foreground sm:text-4xl">
            Try it on this computer for 14 days
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-primary-foreground/90">
            Install it, bill a few customers with your real stock, and check the
            batch and expiry handling. Decide after the trial — nothing is
            charged automatically.
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-background px-6 py-3 text-sm font-semibold text-foreground transition hover:scale-[1.02]"
          >
            Start the trial <ArrowRight className="h-4 w-4" />
          </Link>
          <div className="mt-5 inline-flex items-center gap-1.5 text-xs text-primary-foreground/80">
            <HardDriveDownload className="h-3.5 w-3.5" />
            Install on this PC · no internet required afterwards
          </div>
        </div>
      </div>
    </section>
  )
}