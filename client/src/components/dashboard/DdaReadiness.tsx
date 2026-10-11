import { getValidPrescriptions } from "@/api/prescriptions"
import { getProfile } from "@/api/settings"
import { Card, CardContent } from "@/components/ui/card"
import { useQuery } from "@tanstack/react-query"
import { CheckCircle2, CircleAlert, ShieldCheck } from "lucide-react"
import { Link } from "react-router-dom"

export default function DdaReadiness() {
  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: getProfile,
    staleTime: 60_000,
  })

  const { data: rxRes } = useQuery({
    queryKey: ["valid-prescriptions-count"],
    queryFn: () => getValidPrescriptions(),
    staleTime: 60_000,
  })

  const shop = profile?.shop as any
  const rxCount = (rxRes?.data?.data ?? rxRes?.data ?? []).length

  const checks = [
    { label: "DDA registration", done: !!shop?.ddaRegNo, link: "/dashboard/settings" },
    { label: "Pharmacist on record", done: !!shop?.pharmacistName, link: "/dashboard/settings" },
    { label: "PAN / VAT number", done: !!shop?.panNo, link: "/dashboard/settings" },
    { label: `${rxCount} active prescription${rxCount === 1 ? "" : "s"}`, done: rxCount > 0, link: "/dashboard/prescriptions" },
  ]
  const done = checks.filter((c) => c.done).length

  return (
    <Card className="shadow-soft">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="h-4 w-4 text-primary" />
            DDA Readiness
          </span>
          <span className="text-xs text-muted-foreground">
            {done}/{checks.length} ready
          </span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="bg-gradient-primary h-full rounded-full transition-all"
            style={{ width: `${(done / checks.length) * 100}%` }}
          />
        </div>
        <ul className="mt-3 space-y-2">
          {checks.map((c) => (
            <li key={c.label}>
              <Link
                to={c.link}
                className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
              >
                {c.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                ) : (
                  <CircleAlert className="h-3.5 w-3.5 shrink-0 text-warning" />
                )}
                {c.label}
                {!c.done && <span className="ml-auto underline">fix →</span>}
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
