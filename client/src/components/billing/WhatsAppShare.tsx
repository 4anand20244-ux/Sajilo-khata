import { getProfile } from "@/api/settings"
import {
  drawReceiptImage,
  formatReceiptText,
  normalizePhoneNP,
  openWhatsAppChat,
  promptPatientPhone,
  shareReceiptImage,
  type ReceiptSale,
} from "@/lib/whatsapp"
import { Button } from "@/components/ui/button"
import { useQuery } from "@tanstack/react-query"
import { ImageDown, MessageCircle } from "lucide-react"
import { useState } from "react"
import toast from "react-hot-toast"

/**
 * WhatsApp receipt sharing — no WhatsApp API.
 * Uses the owner's own logged-in WhatsApp via wa.me links + share sheet.
 */
export function WhatsAppShare({ sale }: { sale: ReceiptSale | null | undefined }) {
  const [working, setWorking] = useState(false)
  const { data: profile } = useQuery({ queryKey: ["profile"], queryFn: getProfile })

  if (!sale) return null
  const shop = {
    name: profile?.shop?.name ?? JSON.parse(localStorage.getItem("shop") || "null")?.name,
    address: profile?.shop?.address,
    phone: profile?.shop?.phone,
    ddaRegNo: (profile?.shop as any)?.ddaRegNo,
    pharmacistName: (profile?.shop as any)?.pharmacistName,
    panNo: (profile?.shop as any)?.panNo,
  }

  const sendText = () => {
    const text = formatReceiptText(sale, shop)
    let phone = normalizePhoneNP(sale.customer?.phone)
    if (!phone) {
      phone = promptPatientPhone()
      if (!phone) {
        toast.error("Patient phone number needed for WhatsApp")
        return
      }
    }
    openWhatsAppChat(phone, text)
    toast.success("Opening WhatsApp — press send")
  }

  const sendImage = async () => {
    setWorking(true)
    try {
      const blob = await drawReceiptImage(sale, shop)
      const result = await shareReceiptImage(blob, `${sale.invoiceNumber}-receipt.png`)
      if (result === "downloaded") {
        toast.success("Receipt image downloaded — attach it in WhatsApp")
      }
    } catch {
      toast.error("Could not make receipt image")
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="space-y-2">
      <Button
        className="w-full bg-[#25D366] text-white hover:bg-[#1fae55]"
        onClick={sendText}
      >
        <MessageCircle className="mr-2 h-4 w-4" />
        Send Receipt on WhatsApp
      </Button>
      <Button
        variant="outline"
        className="w-full"
        disabled={working}
        onClick={sendImage}
      >
        <ImageDown className="mr-2 h-4 w-4" />
        {working ? "Making image…" : "Receipt Image (share / download)"}
      </Button>
      {!normalizePhoneNP(sale.customer?.phone) && (
        <p className="text-center text-xs text-muted-foreground">
          No patient number on this bill — you'll be asked to type it.
        </p>
      )}
    </div>
  )
}
