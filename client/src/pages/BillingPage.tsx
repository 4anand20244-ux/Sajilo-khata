import { AppShell } from "@/components/billing/app-shell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

import { Search, User, X } from "lucide-react"
import { useEffect, useState } from "react"

import type { RootState } from "@/store/store"
import { useDispatch, useSelector } from "react-redux"

import { ScannerPairing } from "@/components/scan/ScannerPairing"
import { useDebounce } from "@/hooks/useDebounce"
import { useProducts } from "@/query/useInventory"
import { ScanLine } from "lucide-react" // or any icon you're using

import {
  addStrip,
  clearCart,
  decreaseQty,
  increaseQty,
  removeItem,
  setUnitMode,
} from "@/store/slices/cartSlice"

import { createSale } from "@/api/billing"
import { getValidPrescriptions } from "@/api/prescriptions"

import { BillingSummary } from "@/components/billing/BillingSummary"
import { CartItem } from "@/components/billing/CartItem"
import { CustomerSelect } from "@/components/billing/CustomerSelect"
import { PaymentPanel } from "@/components/billing/PaymentPanel"
import { ProductGrid } from "@/components/billing/ProductGrid"
import { SaleSuccessSheet } from "@/components/billing/SaleSuccessSheet"

import toast from "react-hot-toast"

type Customer = { id: number; name: string; phone: string; address?: string }
type CompletedSale = {
  id: number
  invoiceNumber: string
  totalAmount: number
  paymentMethod: string
  paymentStatus: string
}

export default function BillingPage() {
  const dispatch = useDispatch()
  const cart = useSelector((state: RootState) => state.cart.items)
  const [showScanner, setShowScanner] = useState(false)
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebounce(search, 400)

  const [method, setMethod] = useState<"qr" | "cash" | "credit">("cash")
  const [discount, setDiscount] = useState(0)
  const [tax, setTax] = useState(0)
  const [loading, setLoading] = useState(false)

  // Customer
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [customerSheetOpen, setCustomerSheetOpen] = useState(false)

  // Prescription (required for Rx medicines — DDA rule)
  const [prescriptionId, setPrescriptionId] = useState("")
  const [validRx, setValidRx] = useState<any[]>([])

  // Sale success
  const [completedSale, setCompletedSale] = useState<CompletedSale | null>(null)
  const [successOpen, setSuccessOpen] = useState(false)

  const { data } = useProducts({
    search: debouncedSearch,
    limit: 1000,
  })

  const products = data?.products ?? data ?? []

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  const total = subtotal - discount + tax
  const hasRx = cart.some((i) => (i as any).requiresPrescription)

  useEffect(() => {
    if (hasRx) loadValidRx(customer?.id)
    else {
      setValidRx([])
      setPrescriptionId("")
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasRx, customer?.id])

  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      toast.error("Cart is empty")
      return
    }

    if (method === "credit" && !customer) {
      toast.error("Please select a patient for Khata sales")
      setCustomerSheetOpen(true)
      return
    }

    if (hasRx && !prescriptionId) {
      toast.error("Rx medicines need a valid prescription — please select one")
      return
    }

    setLoading(true)
    try {
      const res = await createSale({
        items: cart.map((item) => ({
          productId: Number(item.id),
          quantity: item.qty,
          unitPrice: item.price,
        })),
        paymentMethod: method,
        discount: discount || undefined,
        tax: tax || undefined,
        paidAmount: method === "credit" ? 0 : total,
        customerId: customer?.id,
        prescriptionId: prescriptionId ? Number(prescriptionId) : undefined,
      })
      const sale = res.data?.data ?? res.data
      setCompletedSale(sale)
      setSuccessOpen(true)
      dispatch(clearCart())
      setDiscount(0)
      setTax(0)
      setCustomer(null)
      setPrescriptionId("")
      toast.success("Sale completed!")
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? "Failed to complete sale"
      toast.error(Array.isArray(msg) ? msg[0] : msg)
    } finally {
      setLoading(false)
    }
  }

  // Load valid prescriptions when the cart contains Rx medicines
  const loadValidRx = async (customerId?: number) => {
    try {
      const res = await getValidPrescriptions(customerId)
      const list = res.data.data ?? res.data ?? []
      setValidRx(list)
      // Keep selection only if still valid
      setPrescriptionId((prev) =>
        prev && list.some((r: any) => String(r.id) === String(prev)) ? prev : ""
      )
    } catch {
      setValidRx([])
    }
  }

  const handleSuccessClose = () => {
    setSuccessOpen(false)
    setCompletedSale(null)
  }

  return (
    <AppShell title="New Sale" subtitle="Pharmacy POS — batch & expiry tracked (FEFO)">
      {/* Toolbar row — outside the grid */}
      <div className="mb-4 flex justify-end">
        <button
          onClick={() => setShowScanner(true)}
          className="bg-gradient-primary shadow-glow flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-primary-foreground"
        >
          <ScanLine size={16} />
          Scan with Phone
        </button>
      </div>

      {hasRx && (
        <div className="mb-4 rounded-lg border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
          <p className="mb-2">
            This sale contains <strong>Rx (prescription)</strong> medicines. A valid
            prescription is <strong>required</strong> (DDA rule).
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              className="flex h-9 flex-1 rounded-md border border-yellow-300 bg-white px-3 text-sm text-foreground"
              value={prescriptionId}
              onChange={(e) => setPrescriptionId(e.target.value)}
            >
              <option value="">Select prescription…</option>
              {validRx.map((r: any) => (
                <option key={r.id} value={r.id}>
                  #{r.id} · {r.customer?.name ?? "Walk-in"}
                  {r.doctorName ? ` · ${r.doctorName}` : ""}
                  {r.validTill ? ` · till ${r.validTill}` : ""}
                </option>
              ))}
            </select>
            {validRx.length === 0 && (
              <span className="text-xs">
                No valid prescriptions{customer ? ` for ${customer.name}` : ""}.{" "}
                <a href="/dashboard/prescriptions" className="underline">
                  Add one →
                </a>
              </span>
            )}
          </div>
        </div>
      )}

      <ScannerPairing
        open={showScanner}
        onClose={() => setShowScanner(false)}
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_400px]">
        {/* Medicine search & grid */}
        <Card>
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search medicines — generic, brand, manufacturer…"
                className="pl-9"
              />
            </div>

            <ProductGrid
              products={products}
              onAdd={(p) =>
                dispatch(
                  addStrip({
                    id: p.id,
                    name: p.name,
                    // Price of ONE base unit (pc) — the API bills in pcs.
                    price: Number(p.sellingPrice),
                    packSize: Number(p.packSize) || 1,
                    img: p.imageUrl,
                    requiresPrescription: !!(p as any).requiresPrescription,
                  }),
                )
              }
            />
          </CardContent>
        </Card>

        {/* Cart & payment sidebar */}
        <div className="space-y-4">
          {/* Patient selection */}
          <Card>
            <CardContent className="p-4">
              {customer ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" />
                    <div>
                      <p className="text-sm font-medium">{customer.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {customer.phone}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCustomerSheetOpen(true)}
                    >
                      Change
                    </Button>
                    <button onClick={() => setCustomer(null)}>
                      <X className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setCustomerSheetOpen(true)}
                >
                  <User className="mr-2 h-4 w-4" />
                  Select Patient (Optional)
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Cart items */}
          <Card>
            <CardHeader title="Cart" subtitle={`${cart.length} items`} />

            <CardContent className="space-y-2">
              {cart.length === 0 && (
                <p className="text-center text-sm text-muted-foreground">
                  Cart is empty
                </p>
              )}

              {cart.map((i) => (
                <CartItem
                  key={i.id}
                  item={i}
                  onIncrease={() => dispatch(increaseQty(i.id))}
                  onDecrease={() => dispatch(decreaseQty(i.id))}
                  onRemove={() => dispatch(removeItem(i.id))}
                  onUnitModeChange={(unitMode) =>
                    dispatch(setUnitMode({ id: i.id, unitMode }))
                  }
                />
              ))}
            </CardContent>

            <CardContent className="border-t p-4">
              <BillingSummary
                subtotal={subtotal}
                discount={discount}
                tax={tax}
                total={total}
                onDiscountChange={setDiscount}
                onTaxChange={setTax}
              />
            </CardContent>
          </Card>

          {/* Payment */}
          <Card>
            <CardHeader title="Payment Method" />

            <CardContent>
              <PaymentPanel
                method={method}
                total={total}
                loading={loading}
                disabled={cart.length === 0}
                onMethodChange={setMethod}
                onCompleteSale={handleCompleteSale}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Sheets */}
      <CustomerSelect
        open={customerSheetOpen}
        onOpenChange={setCustomerSheetOpen}
        selected={customer}
        onSelect={setCustomer}
      />

      <SaleSuccessSheet
        open={successOpen}
        onClose={handleSuccessClose}
        sale={completedSale}
      />
    </AppShell>
  )
}
