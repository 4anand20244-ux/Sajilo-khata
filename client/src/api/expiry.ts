import { api } from "@/services/api-client";

export type MedicineBatch = {
  id: number;
  batchNo: string;
  mfgDate?: string | null;
  expiryDate?: string | null;
  quantity: number;
  purchasePrice?: number | null;
  sellingPrice?: number | null;
  supplierName?: string | null;
  product?: { id: number; name: string };
};

export type ExpiryAnalytics = {
  nearExpiryCount: number;
  nearExpiryValue: number;
  expiredCount: number;
  expiredValue: number;
  items: {
    batchId: number;
    batchNo: string;
    expiryDate: string;
    quantity: number;
    productId: number;
    productName: string;
    expired: boolean;
  }[];
};

export const getBatches = (params?: {
  productId?: number;
  days?: number;
  expired?: boolean;
}) => api.get<MedicineBatch[]>("/medicine-batches", { params });

export const getNearExpiry = (days = 90) =>
  api.get<MedicineBatch[]>("/medicine-batches/near-expiry", {
    params: { days },
  });

export const getExpiredBatches = () =>
  api.get<MedicineBatch[]>("/medicine-batches/expired");

export const getBatchStats = (days = 90) =>
  api.get("/medicine-batches/stats", { params: { days } });

export const createBatch = (data: {
  productId: number;
  batchNo: string;
  mfgDate?: string;
  expiryDate?: string;
  quantity: number;
  purchasePrice?: number;
  sellingPrice?: number;
  supplierName?: string;
}) => api.post("/medicine-batches", data);

export const deleteBatch = (id: number) =>
  api.delete(`/medicine-batches/${id}`);

export const getExpiryAnalytics = (days = 90) =>
  api.get<ExpiryAnalytics>("/dashboard/expiry-analytics", {
    params: { days },
  });
