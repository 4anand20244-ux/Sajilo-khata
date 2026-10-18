import type { MedicineBatch } from "@/api/expiry"
import { getBatches } from "@/api/expiry"
import type { ReorderItem, StockMovement } from "@/api/inventory"
import { getReorderList, getStockMovements } from "@/api/inventory"
import { formatStripPcs } from "@/lib/format"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowDownLeft,
  ArrowUpRight,
  Layers,
  ScrollText,
  ShoppingCart,
  SlidersHorizontal,
} from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"

const REASON_LABELS: Record<string, string> = {
  expired: "Expired write-off",
  damage: "Damaged",
  theft: "Missing / stolen",
  "count-correction": "Count correction",
  "opening-stock": "Opening stock",
  other: "Other",
}

function expiryState(expiryDate?: string | null) {
  if (!expiryDate) return { label: "No date", tone: "muted" as const }
  const today = new Date().toISOString().split("T")[0]
  if (expiryDate < today) return { label: "Expired", tone: "destructive" as const }
  const limit = new Date()
  limit.setDate(limit.getDate() + 90)
  if (expiryDate <= limit.toISOString().split("T")[0])
    return { label: "Expiring soon", tone: "warning" as const }
  return { label: "OK", tone: "muted" as const }
}

/**
 * One home for the three questions a shopkeeper asks about stock:
 * what must I buy, which batches are on the shelf, and where did this stock go.
 * The ledger matters at DDA inspection — every movement is attributable.
 */
export default function StockPage() {
  const [tab, setTab] = useState("reorder")
  const [reorderSearch, setReorderSearch] = useState("")
  const [batchesSearch, setBatchesSearch] = useState("")
  const [batchesPage, setBatchesPage] = useState(1)
  const [batchesTotalPages, setBatchesTotalPages] = useState(1)
  const [ledgerSearch, setLedgerSearch] = useState("")
  const [ledgerPage, setLedgerPage] = useState(1)
  const [ledgerTotalPages, setLedgerTotalPages] = useState(1)

  const reorder = useQuery({
    queryKey: ["reorder"],
    queryFn: async () => {
      const res = await getReorderList()
      return res.data.data
    },
  })

  const batches = useQuery({
    queryKey: ["all-batches", batchesSearch, batchesPage],
    queryFn: async () => {
      const res = await getBatches({
        search: batchesSearch.trim() || undefined,
        page: batchesPage,
        limit: 10,
      })
      setBatchesTotalPages(res.data.meta?.totalPages ?? 1)
      return (res.data.data ?? []) as MedicineBatch[]
    },
  })

  const movements = useQuery({
    queryKey: ["stock-movements", ledgerSearch, ledgerPage],
    queryFn: async () => {
      const res = await getStockMovements({
        page: ledgerPage,
        limit: 10,
        search: ledgerSearch.trim() || undefined,
      })
      setLedgerTotalPages(res.data.meta?.totalPages ?? 1)
      return (res.data.data ?? []) as StockMovement[]
    },
  })

  const q = reorderSearch.trim().toLowerCase()
  const matches = (...parts: Array<string | null | undefined>) =>
    !q || parts.some((p) => p?.toLowerCase().includes(q))

  const reorderItems = (reorder.data?.items ?? []).filter((i) =>
    matches(i.name, i.genericName, i.supplierName),
  )
  const batchRows = (batches.data ?? []) as MedicineBatch[]
  const movementRows = (movements.data ?? []) as StockMovement[]

  return (
    <div className="flex flex-col gap-4 p-6">
      <div>
        <h1 className="font-display flex items-center gap-2 text-2xl font-bold">
          <Layers className="h-6 w-6 text-primary" />
          Stock
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Counts shown are <strong>sellable</strong> stock — expired batches
          cannot be handed to a customer, so they never hide a stockout.
        </p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="reorder">
            <ShoppingCart className="mr-1.5 h-4 w-4" />
            To order
            {reorder.data?.totalCount ? (
              <Badge
                variant={reorder.data.outOfStockCount ? "destructive" : "secondary"}
                className="ml-2"
              >
                {reorder.data.totalCount}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="batches">
            <Layers className="mr-1.5 h-4 w-4" />
            Batches
          </TabsTrigger>
          <TabsTrigger value="ledger">
            <ScrollText className="mr-1.5 h-4 w-4" />
            Stock ledger
          </TabsTrigger>
        </TabsList>

        {/* ── REORDER ── */}
        <TabsContent value="reorder" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
                  <Input
                    value={reorderSearch}
                    onChange={(e) => setReorderSearch(e.target.value)}
                    placeholder="Search medicine or supplier…"
                    className="max-w-xs"
                  />
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to="/dashboard/purchase">
                    Record a purchase
                  </Link>
                </Button>
              </div>

              {reorder.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : reorderItems.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  Everything is above its alert level. Nothing to order right
                  now.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Medicine</TableHead>
                      <TableHead>Sellable</TableHead>
                      <TableHead>Order qty</TableHead>
                      <TableHead>Supplier</TableHead>
                      <TableHead className="text-right">Est. cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reorderItems.map((r: ReorderItem) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <div className="font-medium">{r.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {[r.genericName, r.strength]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        </TableCell>
                        <TableCell>
                          {r.outOfStock ? (
                            <Badge variant="destructive">Out of stock</Badge>
                          ) : (
                            <span className="text-warning">
                              {formatStripPcs(r.sellableStock, r.packSize)}
                            </span>
                          )}
                          {r.stock - r.sellableStock > 0 && (
                            <div className="text-[11px] text-muted-foreground">
                              +{r.stock - r.sellableStock} expired
                            </div>
                          )}
                          <div className="text-[11px] text-muted-foreground">
                            alert at {r.lowStockLimit}
                          </div>
                        </TableCell>
                        <TableCell className="font-semibold">
                          {formatStripPcs(r.suggestedQty, r.packSize)}
                        </TableCell>
                        <TableCell className="text-sm">
                          {r.supplierName || (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          Rs{" "}
                          {(r.suggestedQty * Number(r.lastPurchasePrice)).toFixed(
                            0,
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── BATCHES ── */}
        <TabsContent value="batches" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              <div className="mb-4 flex items-center gap-2">
                <Input
                  value={batchesSearch}
                  onChange={(e) => {
                    setBatchesSearch(e.target.value)
                    setBatchesPage(1)
                  }}
                  placeholder="Search batch, medicine or supplier…"
                  className="max-w-xs"
                />
              </div>

              {batches.isLoading ? (
                <Skeleton className="h-40 w-full" />
              ) : batchRows.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  No batches yet. Record a purchase to capture batch numbers
                  and expiry dates.
                </div>
              ) : (
                <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Medicine</TableHead>
                      <TableHead>Batch</TableHead>
                      <TableHead>Expiry</TableHead>
                      <TableHead className="text-right">In stock</TableHead>
                      <TableHead>Supplier</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {batchRows.map((b: any) => {
                      const st = expiryState(b.expiryDate)
                      return (
                        <TableRow key={b.id}>
                          <TableCell>
                            <div className="font-medium">{b.product?.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {b.product?.genericName}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {b.batchNo || "—"}
                          </TableCell>
                          <TableCell className="text-xs">
                            {b.expiryDate || "—"}
                          </TableCell>
                          <TableCell className="text-right font-semibold">
                            {b.quantity > 0 ? b.quantity : "—"}
                          </TableCell>
                          <TableCell className="text-sm">
                            {b.supplierName || (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {st.tone === "destructive" ? (
                              <Badge variant="destructive">{st.label}</Badge>
                            ) : st.tone === "warning" ? (
                              <Badge
                                variant="outline"
                                className="border-warning text-warning"
                              >
                                {st.label}
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {st.label}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
                <PaginationBar
                  page={batchesPage}
                  totalPages={batchesTotalPages}
                  onChange={setBatchesPage}
                />
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── LEDGER ── */}
        <TabsContent value="ledger" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              <div className="mb-4">
                <Input
                  value={ledgerSearch}
                  onChange={(e) => {
                    setLedgerSearch(e.target.value)
                    setLedgerPage(1)
                  }}
                  placeholder="Search medicine or reason…"
                  className="max-w-xs"
                />
              </div>

              {movements.isLoading ? (
                <Skeleton className="h-40 w-full" />
              ) : movementRows.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  No stock movements recorded yet.
                </div>
              ) : (
                <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>When</TableHead>
                      <TableHead>Medicine</TableHead>
                      <TableHead>Movement</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead>Reason</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {movementRows.map((m) => {
                      // "in"/"out" are stored as magnitudes; adjustments are
                      // already signed. Show a single consistent +/- so the
                      // ledger reads correctly at a DDA inspection.
                      const signed =
                        m.type === "out" ? -Math.abs(m.quantity) : m.quantity
                      return (
                      <TableRow key={m.id}>
                        <TableCell className="whitespace-nowrap text-xs">
                          {new Date(m.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-sm">
                          {m.product?.name ?? "—"}
                        </TableCell>
                        <TableCell>
                          {m.type === "in" ? (
                            <span className="inline-flex items-center gap-1 text-xs text-success">
                              <ArrowDownLeft className="h-3.5 w-3.5" />
                              Stock in
                            </span>
                          ) : m.type === "out" ? (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <ArrowUpRight className="h-3.5 w-3.5" />
                              Stock out
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-warning">
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                              Adjusted
                            </span>
                          )}
                        </TableCell>
                        <TableCell
                          className={`text-right font-semibold ${
                            signed < 0 ? "text-destructive" : "text-success"
                          }`}
                        >
                          {signed > 0 ? `+${signed}` : signed}
                        </TableCell>
                        <TableCell className="text-xs">
                          {m.reason
                            ? (REASON_LABELS[m.reason] ?? m.reason)
                            : m.referenceType ?? "—"}
                          {m.note && (
                            <span className="block text-muted-foreground">
                              {m.note}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
                <PaginationBar
                  page={ledgerPage}
                  totalPages={ledgerTotalPages}
                  onChange={setLedgerPage}
                />
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}