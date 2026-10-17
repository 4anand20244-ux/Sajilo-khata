import { Check, Gift, Shield } from "lucide-react"

const features = [
  "Unlimited medicines during trial",
  "Batch & expiry tracking (FEFO)",
  "DDA-ready billing on thermal paper",
  "Digital khata & prescription records",
  "Runs offline — no internet needed",
]

export function AuthHero() {
  return (
    <section className="hidden lg:block">
      <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1 text-sm font-medium text-primary">
        <Gift className="h-4 w-4" />
        1 month free trial
      </div>

      <h1 className="mt-6 text-5xl leading-tight font-bold tracking-tight">
        Run your pharmacy
        <span className="block text-primary">the smart way.</span>
      </h1>

      <p className="mt-5 max-w-xl text-lg text-muted-foreground">
        Medicines, batches, expiry, prescriptions and billing — built for
        pharmacies in Nepal.
      </p>

      <div className="mt-10 space-y-4">
        {features.map((item) => (
          <div key={item} className="flex items-center gap-3">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Check className="h-4 w-4" />
            </div>

            <span className="text-muted-foreground">{item}</span>
          </div>
        ))}
      </div>

      <div className="mt-10 flex items-center gap-4 rounded-3xl border bg-card p-5 shadow-sm">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Shield className="h-5 w-5" />
        </div>

        <div>
          <div className="font-semibold">Your data stays here</div>

          <div className="text-sm text-muted-foreground">
            Stored on this computer, never uploaded
          </div>
        </div>
      </div>
    </section>
  )
}
