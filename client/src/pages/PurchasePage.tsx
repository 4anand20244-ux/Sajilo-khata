import type { Purchase } from "@/api/purchases"
import {
  createPurchase,
  deletePurchase,
  getPurchaseSummary,
  getPurchases,
} from "@/api/purchases"
import { getProducts } from "@/api/inventory"
import { PurchaseForm } from "@/components/purchase/PurchaseForm"
import { PaginationBar } from "@/components/shared/PaginationBar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useDebounce } from "@/hooks/useDebounce"
import { formatNPR } from "@/lib/format"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { PackagePlus, ShoppingCart, Trash2 } from "lucide-react"
import { useState } from "react"
import toast from "react-hot-toast"

const statusVariant: Record<string, "default" | "secondary" | "outline"> = {
  paid: "default",
  partial: "secondary",
  due: "outline",
}

/**
 * Stock-in screen. Without it a shop has no way to record buying medicine, so
 * the purchase register the DDA asks for does not exist and stock has to be
 * typed in by hand on the medicine form.
 */
export default function PurchasePage() {
  const queryClient = useQueryClient()
  const limit = 10
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const debouncedSearch = useDebounce(search, 400)

  const purchasesQuery = useQuery({
    queryKey: ["purchases", page, debouncedSearch],
    queryFn: async () => {
      const res = await getPurchases({
        search: debouncedSearch || undefined,
        page,
        limit,
      })
      setTotalPages(res.data.meta?.totalPages ?? 1)
      return (res.data.data ?? []) as Purchase[]
    },
  })

  const summaryQuery = useQuery({
    queryKey: ["purchases", "summary"],
    queryFn: async () => {
      const res = await getPurchaseSummary()
      return res.data.data ?? res.data
    },
  })

  const productsQuery = useQuery({
    queryKey: ["products", "for-purchase", debouncedSearch],
    queryFn: async () => {
      const res = await getProducts({ search: debouncedSearch, limit: 200 })
      const data = res.data.data ?? res.data
      return (data?.products ?? []) as any[]
    },
  })

  const createMutation = useMutation({
    mutationFn: createPurchase,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchases"] })
      queryClient.invalidateQueries({ queryKey: ["products"] })
      queryClient.invalidateQueries({ queryKey: ["inventory-stats"] })
      queryClient.invalidateQueries({ queryKey: ["expiry-analytics"] })
      toast.success("Purchase saved — stock and batches added")
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? "Could not save purchase")
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deletePurchase,
    onSuccess: () => {
      // Server-side paging: if this was the page's only row, step back rather
      // than leaving the shop looking at an empty page.
      const emptiedPage = (purchasesQuery.data ?? []).length === 1 && page > 1
      queryClient.invalidateQueries({ queryKey: ["purchases", "summary"] })
      if (emptiedPage) {
        setPage((p) => p - 1)
      } else {
        queryClient.invalidateQueries({ queryKey: ["purchases"] })
      }
      queryClient.invalidateQueries({ queryKey: ["products"] })
      queryClient.invalidateQueries({ queryKey: ["inventory-stats"] })
      queryClient.invalidateQueries({ queryKey: ["expiry-analytics"] })
      toast.success("Purchase reversed — stock returned")
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? "Could not reverse purchase")
    },
  })

  const purchases = purchasesQuery.data ?? []
  const summary = summaryQuery.data

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display flex items-center gap-2 text-2xl font-bold">
            <ShoppingCart className="h-6 w-6 text-primary" />
            Purchase / Stock In
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Record the distributor&apos;s invoice. Batch and expiry come from the
            pack, so FEFO and the expiry report stay correct.
          </p>
        </div>
        <div className="flex gap-4 text-right">
          <div>
            <div className="text-xs text-muted-foreground">Purchases</div>
            <div className="font-display text-lg font-bold">
              {summary?.count ?? 0}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Total billed</div>
            <div className="font-display text-lg font-bold">
              {formatNPR(summary?.totalBilled ?? 0)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Outstanding</div>
            <div className="font-display text-lg font-bold text-warning">
              {formatNPR(summary?.totalDue ?? 0)}
            </div>
          </div>
        </div>
      </div>

      <PurchaseForm
        products={productsQuery.data ?? []}
        saving={createMutation.isPending}
        onSubmit={(payload) => createMutation.mutate(payload)}
      />

      <Card>
        <CardHeader>
          <h3 className="text-base font-semibold">Purchase register</h3>
          <p className="text-xs text-muted-foreground">
            Kept for inspection — every supplier invoice recorded at this shop.
          </p>
        </CardHeader>
        <CardContent>
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Filter purchase history…"
            className="mb-3 max-w-xs"
          />

          {purchasesQuery.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : purchases.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <PackagePlus className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium">No purchases recorded yet</p>
              <p className="max-w-sm text-xs text-muted-foreground">
                Add the first invoice above. Stock, batches and expiry dates are
                created automatically.
              </p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Due</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {purchases.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.invoiceNumber}</TableCell>
                      <TableCell>{p.supplierName || "—"}</TableCell>
                      <TableCell className="text-xs">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <span className="text-xs">
                          {p.items?.length ?? 0} item
                          {(p.items?.length ?? 0) === 1 ? "" : "s"}
                        </span>
                      </TableCell>
                      <TableCell>{formatNPR(Number(p.totalAmount))}</TableCell>
                      <TableCell>
                        {Number(p.dueAmount) > 0 ? (
                          <span className="text-warning">
                            {formatNPR(Number(p.dueAmount))}
                          </span>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariant[p.paymentStatus] ?? "outline"}>
                          {p.paymentStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Reverse this purchase and return the stock"
                          onClick={() => {
                            const ok = window.confirm(
                              "Reverse this purchase? The stock and batch quantities will be removed again.",
                            )
                            if (ok) deleteMutation.mutate(p.id)
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <PaginationBar
                page={page}
                totalPages={totalPages}
                onChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
