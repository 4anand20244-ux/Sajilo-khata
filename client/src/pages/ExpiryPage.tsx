import { createBatch, getExpiryAnalytics } from "@/api/expiry"
import { adjustStock, getProducts } from "@/api/inventory"
import { Badge } from "@/components/ui/badge"
import { ExpiryBadge } from "@/components/shared/medicine-badges"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate, formatNPR } from "@/lib/format"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertTriangle, CalendarClock, Plus, Trash2, X } from "lucide-react"
import { useState } from "react"
import toast from "react-hot-toast"

export default function ExpiryPage() {
  const queryClient = useQueryClient()
  const [days, setDays] = useState(90)
  const [tab, setTab] = useState<"all" | "expired">("all")
  const [addOpen, setAddOpen] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ["expiry-analytics", days],
    queryFn: async () => {
      const res = await getExpiryAnalytics(days)
      return res.data.data ?? res.data
    },
  })

  /**
   * Writes the batch down to zero instead of deleting the record. Deleting
   * erased the audit trail — the DDA wants to see that expired stock was
   * quarantined and written off, not that it silently vanished.
   */
  const removeMutation = useMutation({
    mutationFn: ({ batchId, productId, quantity }: {
      batchId: number
      productId: number
      quantity: number
    }) =>
      adjustStock({
        productId,
        batchId,
        mode: quantity > 0 ? "set" : "remove",
        quantity: 0,
        reason: "expired",
        note: "Expired batch written off from Expiry page",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expiry-analytics"] })
      queryClient.invalidateQueries({ queryKey: ["products"] })
      queryClient.invalidateQueries({ queryKey: ["inventory-stats"] })
      toast.success("Expired stock written off and recorded")
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? "Failed to write off batch")
    },
  })

  const items = (data?.items ?? []).filter((i: any) =>
    tab === "expired" ? i.expired : true
  )

  const addMutation = useMutation({
    mutationFn: createBatch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expiry-analytics"] })
      queryClient.invalidateQueries({ queryKey: ["products"] })
      queryClient.invalidateQueries({ queryKey: ["inventory-stats"] })
      toast.success("Batch added — stock updated")
      setAddOpen(false)
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? "Failed to add batch")
    },
  })

  const handleRemove = (
    batchId: number,
    label: string,
    productId: number,
    quantity: number,
  ) => {
    const ok = window.confirm(
      `Write off expired batch ${label} (${quantity} pcs)?\n\n` +
        `Stock will be set to 0 and the write-off recorded as "expired" in the stock report.`,
    )
    if (!ok) return
    removeMutation.mutate({ batchId, productId, quantity: Number(quantity) || 0 })
  }

  return (
    <div className="flex flex-col gap-1 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display flex items-center gap-2 text-2xl font-bold">
            <CalendarClock className="h-6 w-6 text-primary" />
            Expiry Tracking
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            FEFO dispensing · expired batches are blocked at POS automatically
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Add batch
          </Button>
          <select
            className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            <option value={30}>Next 30 days</option>
            <option value={90}>Next 90 days</option>
            <option value={180}>Next 180 days</option>
          </select>
          <div className="flex rounded-lg border border-input p-0.5 text-sm">
            {(["all", "expired"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-md px-3 py-1.5 capitalize ${
                  tab === t ? "bg-primary text-primary-foreground" : ""
                }`}
              >
                {t === "all" ? "All" : "Expired"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="mt-4 grid gap-4 sm:grid-cols-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-5">
                  <Skeleton className="mb-3 h-4 w-24" />
                  <Skeleton className="h-8 w-12" />
                </CardContent>
              </Card>
            ))
          : [
              {
                l: `Expiring in ${days}d`,
                v: data?.nearExpiryCount ?? 0,
                tone: "warning" as const,
              },
              {
                l: "Near-expiry value",
                v: formatNPR(data?.nearExpiryValue ?? 0),
                tone: null,
              },
              {
                l: "Expired batches",
                v: data?.expiredCount ?? 0,
                tone: "danger" as const,
              },
              {
                l: "Expired value",
                v: formatNPR(data?.expiredValue ?? 0),
                tone: null,
              },
            ].map((s) => (
              <Card key={s.l}>
                <CardContent className="p-5">
                  <div className="text-xs text-muted-foreground">{s.l}</div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="font-display text-2xl font-bold">{s.v}</div>
                    {s.tone && (
                      <Badge
                        variant={
                          s.tone === "danger" ? "destructive" : "outline"
                        }
                      >
                        {s.tone === "danger" ? "blocked" : "review"}
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
      </div>

      {/* Table */}
      <Card className="mt-5">
        <CardContent className="p-5">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medicine</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead className="text-right">Qty (pcs)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6}>
                      <Skeleton className="h-8 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No batches found. Purchases with batch + expiry dates will
                    appear here.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((i: any) => (
                  <TableRow key={i.batchId}>
                    <TableCell className="font-medium">
                      {i.productName}
                    </TableCell>
                    <TableCell className="font-mono">{i.batchNo}</TableCell>
                    <TableCell>
                      {i.expiryDate ? formatDate(i.expiryDate) : "—"}
                    </TableCell>
                    <TableCell className="text-right">{i.quantity}</TableCell>
                    <TableCell>
                      <ExpiryBadge expired={!!i.expired} />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-center">
                        {i.expired && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-500"
                            title="Write off expired stock"
                            onClick={() =>
                              handleRemove(
                                i.batchId,
                                i.batchNo,
                                i.productId,
                                i.quantity,
                              )
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {addOpen && (
        <AddBatchDialog
          onClose={() => setAddOpen(false)}
          onSubmit={(payload) => addMutation.mutate(payload)}
          saving={addMutation.isPending}
        />
      )}
    </div>
  )
}

function AddBatchDialog({
  onClose,
  onSubmit,
  saving,
}: {
  onClose: () => void
  onSubmit: (payload: any) => void
  saving: boolean
}) {
  const [productId, setProductId] = useState("")
  const [batchNo, setBatchNo] = useState("")
  const [mfgDate, setMfgDate] = useState("")
  const [expiryDate, setExpiryDate] = useState("")
  const [quantity, setQuantity] = useState("")
  const [search, setSearch] = useState("")

  const { data } = useQuery({
    queryKey: ["products-for-batch", search],
    queryFn: async () => {
      const res = await getProducts({ search: search || undefined, limit: 50 })
      return res.data.data ?? []
    },
  })
  const products = data ?? []

  const submit = () => {
    if (!productId || !batchNo.trim() || !quantity) {
      toast.error("Medicine, batch no and quantity are required")
      return
    }
    onSubmit({
      productId: Number(productId),
      batchNo: batchNo.trim(),
      mfgDate: mfgDate || undefined,
      expiryDate: expiryDate || undefined,
      quantity: Number(quantity),
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-background p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">Add medicine batch</h2>
          <button onClick={onClose}>
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Search medicine</Label>
            <Input
              placeholder="Type to filter…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Medicine</Label>
            <select
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
            >
              <option value="">Select…</option>
              {products.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.strength ? ` ${p.strength}` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Batch no.</Label>
              <Input
                placeholder="e.g. B1024"
                value={batchNo}
                onChange={(e) => setBatchNo(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Qty (pcs)</Label>
              <Input
                type="number"
                min={1}
                placeholder="100"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Mfg date</Label>
              <Input
                type="date"
                value={mfgDate}
                onChange={(e) => setMfgDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Expiry date</Label>
              <Input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Quantity adds to the medicine's stock. Sales always pick the
            earliest-expiring batch first (FEFO).
          </p>
          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={submit} disabled={saving}>
              {saving ? "Saving…" : "Add batch"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
