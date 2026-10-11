import { Badge } from "@/components/ui/badge"

/**
 * Single pharmacy status-pill convention used across the whole app.
 * Rx = red · Controlled = purple · OTC = green · expiring = amber · expired = red.
 */
export function RxBadge() {
  return (
    <Badge variant="destructive" className="text-[10px] font-bold">
      Rx
    </Badge>
  )
}

export function ControlledBadge() {
  return (
    <Badge className="bg-purple-600 text-[10px] font-bold text-white hover:bg-purple-600">
      Controlled
    </Badge>
  )
}

export function OtcBadge() {
  return (
    <Badge
      variant="outline"
      className="border-success/40 bg-success/10 text-[10px] font-bold text-success"
    >
      OTC
    </Badge>
  )
}

export function FormBadge({ form }: { form?: string | null }) {
  if (!form) return null
  return (
    <Badge variant="outline" className="text-[10px] capitalize">
      {form}
    </Badge>
  )
}

export function ExpiryBadge({ expired }: { expired: boolean }) {
  if (expired) {
    return <Badge variant="destructive">Expired</Badge>
  }
  return (
    <Badge variant="outline" className="border-warning/50 bg-warning/10 text-warning-foreground">
      Expiring soon
    </Badge>
  )
}

export function isRxProduct(p: { requiresPrescription?: boolean; schedule?: string | null }) {
  return !!(p.requiresPrescription || p.schedule === "Rx")
}
