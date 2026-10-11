import { getExpiryAnalytics } from "@/api/expiry"
import { useQuery } from "@tanstack/react-query"
import { AlertTriangle, CalendarClock } from "lucide-react"
import { Link } from "react-router-dom"

export default function ExpiryAlert() {
  const { data } = useQuery({
    queryKey: ["expiry-analytics", 90],
    queryFn: async () => {
      const res = await getExpiryAnalytics(90)
      return res.data.data ?? res.data
    },
    staleTime: 60_000,
  })

  if (!data) return null
  const near = data.nearExpiryCount ?? 0
  const expired = data.expiredCount ?? 0
  if (near === 0 && expired === 0) return null

  return (
    <Link
      to="/dashboard/expiry"
      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition hover:shadow ${
        expired > 0
          ? "border-red-300 bg-red-50 text-red-800"
          : "border-yellow-300 bg-yellow-50 text-yellow-800"
      }`}
    >
      {expired > 0 ? (
        <AlertTriangle className="h-5 w-5 shrink-0" />
      ) : (
        <CalendarClock className="h-5 w-5 shrink-0" />
      )}
      <span>
        {expired > 0 && (
          <strong>
            {expired} expired batch{expired > 1 ? "es" : ""} blocked from sale.{" "}
          </strong>
        )}
        {near > 0 && (
          <span>
            {near} batch{near > 1 ? "es" : ""} expiring within 90 days — review
            now →
          </span>
        )}
        {near === 0 && expired > 0 && <span>Review & quarantine now →</span>}
      </span>
    </Link>
  )
}
