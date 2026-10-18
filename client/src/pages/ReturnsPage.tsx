import { getProducts } from "@/api/inventory"
import { getBatches } from "@/api/expiry"
import {
  createReturn,
  getControlledRegister,
  getDoctorSales,
  getReturns,
  getReturnStats,
} from "@/api/returns"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { Badge } from "@/components/ui/badge"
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
import { Plus, RotateCcw, X } from "lucide-react"
import { useState } from "react"
import toast from "react-hot-toast"

type Tab = "returns" | "controlled" | "doctors"

export default function ReturnsPage() {
  const queryClient = useQueryClient()
  const limit = 10
  const [tab, setTab] = useState<Tab>("returns")
  const [addOpen, setAddOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const { data: returns, isLoading } = useQuery({
    queryKey: ["supplier-returns", page],
    queryFn: async () => {
      const res = await getReturns({ page, limit })
      setTotalPages(res.data.meta?.totalPages ?? 1)
      return res.data.data ?? res.data ?? []
    },
  })

  const { data: stats } = useQuery({
    queryKey: ["return-stats"],
    queryFn: async () => {
      const res = await getReturnStats()
      return res.data.data ?? res.data
    },
  })

  const { data: controlled } = useQuery({
    queryKey: ["controlled-register"],
    queryFn: async () => {
      const res = await getControlledRegister()
      return res.data.data ?? res.data ?? []
    },
    enabled: tab === "controlled",
  })

  const { data: doctors } = useQuery({
    queryKey: ["doctor-sales"],
    queryFn: async () => {
      const res = await getDoctorSales()
      return res.data.data ?? res.data ?? []
    },
    enabled: tab === "doctors",
  })

  const createMutation = useMutation({
    mutationFn: createReturn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["supplier-returns"] })
      queryClient.invalidateQueries({ queryKey: ["return-stats"] })
      queryClient.invalidateQueries({ queryKey: ["products"] })
      queryClient.invalidateQueries({ queryKey: ["inventory-stats"] })
      queryClient.invalidateQueries({ queryKey: ["expiry-analytics"] })
      toast.success("Return recorded — stock updated")
      setAddOpen(false)
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? "Failed to record return")
    },
  })

  const list = returns ?? []

  return (
    <div className="flex flex-col gap-1 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display flex items-center gap-2 text-2xl font-bold">
            <RotateCcw className="h-6 w-6 text-primary" />
            Returns & DDA Reports
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Supplier returns recover cash · controlled register keeps you inspection-ready
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-input p-0.5 text-sm">
            {(
              [
                ["returns", "Returns"],
                ["controlled", "Controlled"],
                ["doctors", "Doctors"],
              ] as [Tab, string][]
            ).map(([t, label]) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-md px-3 py-1.5 ${
                  tab === t ? "bg-primary text-primary-foreground" : ""
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {tab === "returns" && (
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" /> Record return
            </Button>
          )}
        </div>
      </div>

      {tab === "returns" && (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              { l: "Total returns", v: stats?.count ?? 0 },
              { l: "Qty returned (pcs)", v: stats?.totalQty ?? 0 },
              { l: "Value recovered", v: formatNPR(stats?.totalValue ?? 0) },
            ].map((s) => (
              <Card key={s.l}>
                <CardContent className="p-5">
                  <div className="text-xs text-muted-foreground">{s.l}</div>
                  <div className="font-display mt-2 text-2xl font-bold">{s.v}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="mt-5">
            <CardContent className="p-5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead className="text-right">Recovered</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={7}>
                          <Skeleton className="h-8 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : list.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                        No returns yet. Expired or damaged stock sent back to
                        distributors goes here.
                      </TableCell>
                    </TableRow>
                  ) : (
                    list.map((r: any) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">{r.product?.name}</TableCell>
                        <TableCell>{r.supplierName ?? "—"}</TableCell>
                        <TableCell className="font-mono">{r.batchNo ?? "—"}</TableCell>
                        <TableCell className="text-right">{r.quantity}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">{r.reason}</Badge>
                        </TableCell>
                        <TableCell className="text-right">{formatNPR(r.amount)}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {r.createdAt ? formatDate(r.createdAt) : "—"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              <PaginationBar page={page} totalPages={totalPages} onChange={setPage} />
            </CardContent>
          </Card>
        </>
      )}

      {tab === "controlled" && (
        <Card className="mt-5">
          <CardContent className="p-5">
            <p className="mb-3 text-sm text-muted-foreground">
              Every narcotic/controlled sale line — show this register during DDA inspection.
              Mark medicines as <strong>Controlled</strong> in the medicine form.
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Medicine</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Doctor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(controlled ?? []).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      No controlled-medicine sales recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  (controlled ?? []).map((r: any, i: number) => (
                    <TableRow key={i}>
                      <TableCell>{r.date ? formatDate(r.date) : "—"}</TableCell>
                      <TableCell className="font-mono">{r.invoiceNumber}</TableCell>
                      <TableCell className="font-medium">{r.medicine}</TableCell>
                      <TableCell className="text-right">{r.quantity}</TableCell>
                      <TableCell className="font-mono">{r.batchNo ?? "—"}</TableCell>
                      <TableCell>{r.patient}</TableCell>
                      <TableCell>{r.doctor ?? "—"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tab === "doctors" && (
        <Card className="mt-5">
          <CardContent className="p-5">
            <p className="mb-3 text-sm text-muted-foreground">
              Which prescribers drive your revenue — built from prescriptions linked to sales.
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Doctor</TableHead>
                  <TableHead className="text-right">Prescriptions</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(doctors ?? []).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                      No doctor-linked sales yet. Link prescriptions at POS.
                    </TableCell>
                  </TableRow>
                ) : (
                  (doctors ?? []).map((d: any) => (
                    <TableRow key={d.doctor}>
                      <TableCell className="font-medium">{d.doctor}</TableCell>
                      <TableCell className="text-right">{d.prescriptions}</TableCell>
                      <TableCell className="text-right font-semibold">{formatNPR(d.revenue)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {addOpen && (
        <AddReturnDialog
          onClose={() => setAddOpen(false)}
          onSubmit={(payload) => createMutation.mutate(payload)}
          saving={createMutation.isPending}
        />
      )}
    </div>
  )
}

function AddReturnDialog({
  onClose,
  onSubmit,
  saving,
}: {
  onClose: () => void
  onSubmit: (payload: any) => void
  saving: boolean
}) {
  const [productId, setProductId] = useState("")
  const [batchId, setBatchId] = useState("")
  const [supplierName, setSupplierName] = useState("")
  const [quantity, setQuantity] = useState("")
  const [reason, setReason] = useState("expiry")
  const [note, setNote] = useState("")
  const [search, setSearch] = useState("")

  const { data: products } = useQuery({
    queryKey: ["products-for-return", search],
    queryFn: async () => {
      const res = await getProducts({ search: search || undefined, limit: 50 })
      return res.data.data ?? []
    },
  })

  const { data: batches } = useQuery({
    queryKey: ["batches-for-return", productId],
    queryFn: async () => {
      const res = await getBatches({ productId: Number(productId), limit: 100 })
      return res.data.data ?? res.data ?? []
    },
    enabled: !!productId,
  })

  const submit = () => {
    if (!productId || !quantity) {
      toast.error("Medicine and quantity are required")
      return
    }
    onSubmit({
      productId: Number(productId),
      batchId: batchId ? Number(batchId) : undefined,
      supplierName: supplierName || undefined,
      quantity: Number(quantity),
      reason,
      note: note || undefined,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-background p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">Record supplier return</h2>
          <button onClick={onClose}>
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Search medicine</Label>
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Type to filter…" />
          </div>
          <div className="space-y-1.5">
            <Label>Medicine</Label>
            <select
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value)
                setBatchId("")
              }}
            >
              <option value="">Select…</option>
              {(products ?? []).map((p: any) => (
                <option key={p.id} value={p.id}>
                  {p.name} (stock {p.stock})
                </option>
              ))}
            </select>
          </div>
          {productId && (batches ?? []).length > 0 && (
            <div className="space-y-1.5">
              <Label>Batch (optional)</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
              >
                <option value="">No specific batch</option>
                {(batches ?? []).map((b: any) => (
                  <option key={b.id} value={b.id}>
                    {b.batchNo} · qty {b.quantity}
                    {b.expiryDate ? ` · exp ${b.expiryDate}` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Qty (pcs)</Label>
              <Input type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="10" />
            </div>
            <div className="space-y-1.5">
              <Label>Reason</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                <option value="expiry">Expired</option>
                <option value="damaged">Damaged</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Distributor / supplier</Label>
            <Input value={supplierName} onChange={(e) => setSupplierName(e.target.value)} placeholder="e.g. Deurali-Janta" />
          </div>
          <div className="space-y-1.5">
            <Label>Note</Label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note" />
          </div>
          <p className="text-xs text-muted-foreground">
            Refund value defaults to purchase price × qty. Stock is reduced immediately.
          </p>
          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button className="flex-1" onClick={submit} disabled={saving}>
              {saving ? "Saving…" : "Record return"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
