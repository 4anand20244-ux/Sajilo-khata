// src/pages/TrialExpiredPage.tsx
import { Database, KeyRound, ShieldCheck } from "lucide-react"
import { Link } from "react-router-dom"

const INCLUDED_FEATURES = [
  "Unlimited pharmacy billing & DDA invoices",
  "Medicine, batch & expiry management",
  "Prescriptions & patient ledger",
  "Expiry & supplier returns",
  "Priority support",
]

export default function TrialExpiredPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-5 py-16">
      {/* Brand */}
      <Link
        to="/"
        className="mb-10 text-lg font-bold tracking-tight text-foreground"
      >
        Sajilo <span className="text-primary">Pharmacy</span>
      </Link>

      <div className="w-full max-w-md">
        {/* Status card */}
        <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          {/* Icon */}
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-950">
            <svg
              className="h-7 w-7 text-amber-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z"
              />
            </svg>
          </div>

          <h1 className="text-xl font-semibold text-foreground">
            Your free trial has ended
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your free trial has ended. Activate the licence to keep using your
            pharmacy data, billing and prescriptions.
          </p>

          {/* Data safety notice */}
          <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-primary/10 px-4 py-3 text-left">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-xs text-primary">
              Your pharmacy data stays on this computer and is not deleted. Activate
              the licence to pick up right where you left off.
            </p>
          </div>

          {/* The lifetime licence is the only way to keep using the app. */}
          <Link
            to="/dashboard/license"
            className="bg-gradient-primary shadow-glow mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-primary-foreground transition"
          >
            <KeyRound className="h-4 w-4" /> Activate your licence
          </Link>
        </div>

        {/* Features included */}
        <div className="mt-6 rounded-2xl border border-border bg-card p-6">
          <p className="mb-4 text-xs font-medium tracking-wider text-muted-foreground uppercase">
            What&apos;s included
          </p>
          <ul className="space-y-2.5">
            {INCLUDED_FEATURES.map((feature) => (
              <li
                key={feature}
                className="flex items-center gap-2.5 text-sm text-foreground"
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        {/* Footer note */}
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Need help?{" "}
          <a
            href="mailto:support@sajilopharmacy.com"
            className="text-primary underline underline-offset-2"
          >
            support@sajilopharmacy.com
          </a>
        </p>
      </div>
    </div>
  )
}
