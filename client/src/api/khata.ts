import { api } from "@/services/api-client"

export type KhataCustomer = {
  customer: {
    id: number
    name: string
    phone: string
    address?: string
    createdAt: string
  }
  balance: number
}

export type KhataTransaction = {
  id: number
  type: "credit" | "payment"
  amount: string | number
  note?: string
  createdAt: string
  sale?: { id: number; invoiceNumber: string }
}

export type CustomerBalance = {
  totalCredit: number
  totalPayment: number
  balance: number
}

export type KhataSummary = {
  totalDue: number
  customers: number
}

export const getKhataCustomers = (params?: {
  search?: string
  page?: number
  limit?: number
}) => api.get("/khata", { params })

/** Whole-shop totals for the metric cards (the ledger list is paged). */
export const getKhataSummary = (search?: string) =>
  api.get("/khata/summary", {
    params: search ? { search } : {},
  })

export const getCustomerLedger = (customerId: number) =>
  api.get(`/khata/customer/${customerId}`)

export const getCustomerBalance = (customerId: number) =>
  api.get(`/khata/customer/${customerId}/balance`)

export const createKhataPayment = (data: {
  customerId: number
  amount: number
  note?: string
}) => api.post("/khata/pay", data)
