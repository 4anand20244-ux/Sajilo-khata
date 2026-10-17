import type { PurchaseLineInput } from "@/api/purchases"
import type { Product } from "@/api/inventory"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Package, Plus, Trash2 } from "lucide-react"
import { useMemo, useState } from "react"

type Props = {
  products: Product[]
  onSubmit: (payload: {
    supplierName: string
    invoiceNumber: string
    items: PurchaseLineInput[]
    paymentMethod: "cash" | "bank" | "credit" | "mixed"
    paidAmount: number
    note?: string
  }) => void
  saving: boolean
}

type Line = PurchaseLineInput & { key: string }

const newLine = (): Line => ({
  key: Math.random().toString(36).slice(2),
  productId: 0,
  quantity: 1,
  unitPrice: 0,
  batchNo: "",
  mfgDate: "",
  expiryDate: "",
  freeQty: 0,
})

export function PurchaseForm({ products, onSubmit, saving }: Props) {
  const [supplierName, setSupplierName] = useState("")
  const [invoiceNumber, setInvoiceNumber] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<
    "cash" | "bank" | "credit" | "mixed"
  >("cash")
  const [paidAmount, setPaidAmount] = useState("")
  const [note, setNote] = useState("")
  const [lines, setLines] = useState<Line[]>([newLine()])

  const byId = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  )

  const total = lines.reduce(
    (sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0),
    0,
  )
  const valid = lines.some((l) => l.productId > 0 && l.quantity > 0)

  const patch = (key: string, next: Partial<Line>) =>
    setLines((prev) =>
      prev.map((l) => (l.key === key ? { ...l, ...next } : l)),
    )

  const submit = () => {
    const payload = lines
      .filter((l) => l.productId > 0 && Number(l.quantity) > 0)
      .map(({ key: _key, ...rest }) => ({
        ...rest,
        productId: Number(rest.productId),
        quantity: Number(rest.quantity),
        unitPrice: Number(rest.unitPrice),
        freeQty: Number(rest.freeQty) || 0,
      }))
    onSubmit({
      supplierName: supplierName.trim(),
      invoiceNumber: invoiceNumber.trim(),
      items: payload,
      paymentMethod,
      paidAmount: paidAmount === "" ? total : Number(paidAmount),
      note: note || undefined,
    })
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <h3 className="text-base font-semibold">Supplier invoice</h3>
          <p className="text-xs text-muted-foreground">
            Keep the distributor's invoice number — it is part of the purchase
            record the DDA asks for.
          </p>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Supplier</Label>
            <Input
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder="e.g. Nepal Pharma Pvt Ltd"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Invoice number</Label>
            <Input
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="As printed on their bill"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Payment</Label>
            <Select
              value={paymentMethod}
              onValueChange={(v) => setPaymentMethod(v as never)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="bank">Bank transfer</SelectItem>
                <SelectItem value="credit">Credit (pay later)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="text-base font-semibold">Items received</h3>
          <p className="text-xs text-muted-foreground">
            Batch and expiry come from the strip itself. Without a batch the
            stock is counted but cannot be tracked for FEFO.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {lines.map((l, idx) => {
            const p = byId.get(Number(l.productId))
            return (
              <div
                key={l.key}
                className="rounded-xl border p-3 text-sm"
              >
                <div className="grid gap-2 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <Label className="text-xs text-muted-foreground">
                      Medicine
                    </Label>
                    <Select
                      value={String(l.productId)}
                      onValueChange={(v) =>
                        patch(l.key, {
                          productId: Number(v),
                          unitPrice:
                            Number(byId.get(Number(v))?.purchasePrice) ||
                            l.unitPrice,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Search medicine…" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((prod) => (
                          <SelectItem key={prod.id} value={String(prod.id)}>
                            {prod.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="sm:col-span-2">
                    <Label className="text-xs text-muted-foreground">
                      Qty (pcs)
                    </Label>
                    <Input
                      type="number"
                      min={1}
                      value={l.quantity}
                      onChange={(e) =>
                        patch(l.key, { quantity: Number(e.target.value) })
                      }
                    />
                    {p?.packSize > 1 && (
                      <p className="mt-0.5 text-[10px] text-muted-foreground">
                        = {Number(l.quantity) / Number(p.packSize)} strip
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <Label className="text-xs text-muted-foreground">
                      Free qty
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      value={l.freeQty ?? 0}
                      onChange={(e) =>
                        patch(l.key, { freeQty: Number(e.target.value) })
                      }
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <Label className="text-xs text-muted-foreground">
                      Cost/pc
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={l.unitPrice}
                      onChange={(e) =>
                        patch(l.key, { unitPrice: Number(e.target.value) })
                      }
                    />
                  </div>

                  <div className="flex items-end sm:col-span-2">
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {((Number(l.quantity) || 0) *
                          (Number(l.unitPrice) || 0)).toFixed(0)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={lines.length === 1}
                        onClick={() =>
                          setLines((prev) =>
                            prev.filter((x) => x.key !== l.key),
                          )
                        }
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>

                  <div className="sm:col-span-3">
                    <Label className="text-xs text-muted-foreground">
                      Batch no.
                    </Label>
                    <Input
                      value={l.batchNo ?? ""}
                      onChange={(e) =>
                        patch(l.key, { batchNo: e.target.value })
                      }
                      placeholder="From the pack"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <Label className="text-xs text-muted-foreground">
                      Mfg date
                    </Label>
                    <Input
                      type="date"
                      value={l.mfgDate ?? ""}
                      onChange={(e) =>
                        patch(l.key, { mfgDate: e.target.value })
                      }
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <Label className="text-xs text-muted-foreground">
                      Expiry date
                    </Label>
                    <Input
                      type="date"
                      value={l.expiryDate ?? ""}
                      onChange={(e) =>
                        patch(l.key, { expiryDate: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
            )
          })}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setLines((prev) => [...prev, newLine()])}
          >
            <Plus className="h-4 w-4" /> Add another item
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <Label>Amount paid now (Rs)</Label>
            <Input
              type="number"
              min={0}
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              placeholder={String(total.toFixed(2))}
              className="w-44"
            />
            <p className="text-[11px] text-muted-foreground">
              Leave blank if the whole invoice is paid.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs text-muted-foreground">Invoice total</div>
              <div className="font-display text-xl font-bold">
                Rs {total.toFixed(2)}
              </div>
            </div>
            <Button onClick={submit} disabled={!valid || saving}>
              <Package className="h-4 w-4" />
              {saving ? "Saving…" : "Save purchase & add stock"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}