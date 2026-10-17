import { ADJUSTMENT_REASONS, type AdjustmentReason } from "@/api/inventory"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Minus, Plus, Scale } from "lucide-react"
import { useEffect, useState } from "react"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: {
    id: number
    name: string
    stock: number
    packSize?: number | null
  } | null
  currentStock: number
  saving: boolean
  onSubmit: (payload: {
    mode: "add" | "remove" | "set"
    quantity: number
    reason: AdjustmentReason
    note?: string
  }) => void
}

/**
 * Corrects stock that moved without a sale or purchase — expired write-off,
 * breakage, theft, or the gap found when counting the shelf at month end.
 */
export default function AdjustStockSheet({
  open,
  onOpenChange,
  product,
  currentStock,
  saving,
  onSubmit,
}: Props) {
  const [mode, setMode] = useState<"add" | "remove" | "set">("set")
  const [quantity, setQuantity] = useState("0")
  const [reason, setReason] = useState<AdjustmentReason>("count-correction")
  const [note, setNote] = useState("")

  useEffect(() => {
    if (open) {
      setMode("set")
      setQuantity(String(currentStock ?? 0))
      setReason("count-correction")
      setNote("")
    }
  }, [open, currentStock])

  if (!product) return null

  const qty = Number(quantity) || 0
  const delta = mode === "set" ? qty - currentStock : mode === "add" ? qty : -qty
  const invalid =
    delta === 0 || qty < 0 || (mode === "remove" && qty > currentStock)

  const step = (deltaStep: number) =>
    setQuantity(String(Math.max(0, (Number(quantity) || 0) + deltaStep)))

  const submit = () => {
    if (invalid) return
    onSubmit({ mode, quantity: qty, reason, note: note || undefined })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Adjust stock</SheetTitle>
          <SheetDescription>
            {product.name} — system says{" "}
            <strong>{currentStock} pcs</strong> in stock.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-5 overflow-y-auto px-4">
          <div className="space-y-2">
            <Label>What happened?</Label>
            <Select value={mode} onValueChange={(v) => setMode(v as never)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="set">
                  I counted the shelf — use my number
                </SelectItem>
                <SelectItem value="remove">
                  Stock left the shelf (expired, damaged, missing)
                </SelectItem>
                <SelectItem value="add">
                  Stock was added without a purchase bill
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>
              {mode === "set" ? "Counted quantity (pcs)" : "How many pcs?"}
            </Label>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                type="button"
                onClick={() => step(-1)}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <Input
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="text-center"
              />
              <Button
                variant="outline"
                size="icon"
                type="button"
                onClick={() => step(1)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <p
              className={`text-xs ${invalid && delta !== 0 ? "text-destructive" : "text-muted-foreground"}`}
            >
              {mode === "remove" && qty > currentStock
                ? `You can only remove ${currentStock} pcs.`
                : delta === 0
                  ? "No change — stock already matches."
                  : `Stock will change by ${delta > 0 ? "+" : ""}${delta} pcs → ${Math.max(0, currentStock + delta)} pcs`}
            </p>
          </div>

          <div className="space-y-2">
            <Label>Reason</Label>
            <Select
              value={reason}
              onValueChange={(v) => setReason(v as AdjustmentReason)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ADJUSTMENT_REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <Scale className="mt-0.5 h-3 w-3 shrink-0" />
              The reason is saved in the stock report, so a month-end gap can be
              explained instead of looking like missing medicine.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="adjust-note">Note (optional)</Label>
            <Textarea
              id="adjust-note"
              rows={2}
              placeholder="e.g. 5 strips broken during shifting"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={invalid || saving}>
            {saving ? "Saving…" : "Save adjustment"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}