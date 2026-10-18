import { api } from "@/services/api-client";

export type SupplierReturn = {
  id: number;
  supplierName?: string | null;
  batchNo?: string | null;
  quantity: number;
  reason: string;
  amount: number;
  note?: string | null;
  createdAt: string;
  product?: { id: number; name: string };
  batch?: { id: number; batchNo: string } | null;
};

export type ReturnStats = {
  count: number;
  totalQty: number;
  totalValue: number;
  byReason: Record<string, { qty: number; value: number }>;
};

export const getReturns = (params?: { page?: number; limit?: number }) =>
  api.get("/supplier-returns", { params });

export const getReturnStats = () => api.get("/supplier-returns/stats");

export const createReturn = (data: {
  productId: number;
  batchId?: number;
  supplierName?: string;
  batchNo?: string;
  quantity: number;
  reason?: string;
  amount?: number;
  note?: string;
}) => api.post("/supplier-returns", data);

export const getControlledRegister = () => api.get("/dashboard/controlled-register");

export const getDoctorSales = () => api.get("/dashboard/doctor-sales");
