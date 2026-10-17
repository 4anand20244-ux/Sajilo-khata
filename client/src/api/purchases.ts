import { api } from "@/services/api-client"

export type PurchaseItem = {
  id: number
  product: { id: number; name: string; packSize?: number | null }
  quantity: number
  unitPrice: number
  subtotal: number
  batchNo?: string | null
  mfgDate?: string | null
  expiryDate?: string | null
  freeQuantity?: number | null
}

export type Purchase = {
  id: number
  invoiceNumber: string
  supplierName?: string | null
  totalAmount: number
  paidAmount: number
  dueAmount: number
  paymentMethod: string
  paymentStatus: string
  items: PurchaseItem[]
  createdAt: string
}

export type PurchaseLineInput = {
  productId: number
  quantity: number
  unitPrice: number
  batchNo?: string
  mfgDate?: string
  expiryDate?: string
  freeQty?: number
}

export const getPurchases = () => api.get<Purchase[]>("/purchases")

export const getPurchase = (id: number) => api.get<Purchase>(`/purchases/${id}`)

export const createPurchase = (data: {
  supplierName?: string
  invoiceNumber?: string
  items: PurchaseLineInput[]
  discount?: number
  tax?: number
  paidAmount?: number
  paymentMethod: "cash" | "bank" | "credit" | "mixed"
  note?: string
}) => api.post("/purchases", data)

/** Removes the purchase and gives the stock (and batch quantities) back. */
export const deletePurchase = (id: number) => api.delete(`/purchases/${id}`)