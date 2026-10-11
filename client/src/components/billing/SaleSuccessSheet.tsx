import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { downloadReceipt } from "@/api/billing"
import { useSaleDetail } from "@/query/use-sale-detail"
import { CheckCircle2, Printer } from "lucide-react"
import toast from "react-hot-toast"
import { useState } from "react"
import { DesktopPrintButton } from "./DesktopPrintButton"
import { WhatsAppShare } from "./WhatsAppShare"

type Props = {
  open: boolean
  onClose: () => void
  sale: {
    id: number
    invoiceNumber: string
    totalAmount: number
    paymentMethod: string
    paymentStatus: string
  } | null
}

export function SaleSuccessSheet({ open, onClose, sale }: Props) {
  const [printing, setPrinting] = useState(false)
  const { data: detail } = useSaleDetail(open && sale ? sale.id : null)
  const fullSale = (detail as any)?.data ?? detail ?? sale

  const handlePrint = async () => {
    if (!sale) return
    setPrinting(true)
    try {
      const res = await downloadReceipt(sale.id)
      const blob = new Blob([res.data], { type: "application/pdf" })
      const url = URL.createObjectURL(blob)

      // Print via hidden iframe (thermal printer dialog)
      const iframe = document.createElement("iframe")
      iframe.style.display = "none"
      iframe.src = url
      iframe.onload = () => {
        try {
          iframe.contentWindow?.focus()
          iframe.contentWindow?.print()
        } catch {
          window.open(url, "_blank")
        }
        setTimeout(() => {
          URL.revokeObjectURL(url)
          iframe.remove()
        }, 60_000)
      }
      document.body.appendChild(iframe)
    } catch {
      toast.error("Failed to load receipt")
    } finally {
      setPrinting(false)
    }
  }

  if (!sale) return null

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Dispense Complete</SheetTitle>
          <SheetDescription>Medicines dispensed & recorded (FEFO).</SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6 px-1">
          <div className="flex flex-col items-center gap-3">
            <CheckCircle2 className="h-16 w-16 text-green-500" />
            <p className="text-2xl font-bold">Rs {Number(sale.totalAmount).toFixed(2)}</p>
          </div>

          <div className="space-y-2 rounded-lg border p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Invoice</span>
              <span className="font-medium">{sale.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Payment</span>
              <span className="font-medium capitalize">{sale.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <span className="font-medium capitalize">{sale.paymentStatus}</span>
            </div>
          </div>

          <div className="space-y-2">
            <DesktopPrintButton sale={fullSale} />
            <Button
              variant={window.pharmacy?.isDesktop ? "outline" : "default"}
              className={window.pharmacy?.isDesktop ? "w-full" : "bg-gradient-primary w-full text-primary-foreground"}
              disabled={printing}
              onClick={handlePrint}
            >
              <Printer className="mr-2 h-4 w-4" />
              {printing ? "Loading…" : "Print Receipt (Thermal)"}
            </Button>
            <WhatsAppShare sale={fullSale} />
            <Button variant="outline" className="w-full" onClick={onClose}>
              New Sale
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
