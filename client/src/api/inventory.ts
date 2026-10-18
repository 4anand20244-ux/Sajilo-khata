import { api } from "@/services/api-client";
import type { ApiEnvelope } from "@/types/pagination";

export type Product = {
  id: number;
  name: string;
  category?: {
    id: number;
    name: string;
  } | null;
  purchasePrice: number;
  sellingPrice: number;
  stock: number;
  lowStockLimit: number;
  imageUrl?: string;
  // ── Pharmacy fields ──
  genericName?: string | null;
  brandName?: string | null;
  strength?: string | null;
  dosageForm?: string | null;
  packSize?: number | null;
  manufacturer?: string | null;
  requiresPrescription?: boolean;
  schedule?: string | null;
  rackLocation?: string | null;
  isNarcotic?: boolean;
};

export type InventoryStats = {
  total: number;
  lowStock: number;
  expiringSoon: number;
  categories: number;
  stockValue: number;
  rxCount?: number;
  otcCount?: number;
};

export const DOSAGE_FORMS = [
  "tablet",
  "capsule",
  "syrup",
  "injection",
  "drops",
  "ointment",
  "other",
] as const;

const PHARMACY_KEYS = [
  "genericName",
  "brandName",
  "strength",
  "dosageForm",
  "packSize",
  "manufacturer",
  "requiresPrescription",
  "schedule",
  "rackLocation",
  "isNarcotic",
] as const;

function appendProductForm(formData: FormData, data: any) {
  formData.append("name", data.name ?? "");
  if (data.categoryId) formData.append("categoryId", String(data.categoryId));
  formData.append("purchasePrice", String(data.purchasePrice ?? 0));
  formData.append("sellingPrice", String(data.sellingPrice ?? 0));
  formData.append("stock", String(data.stock ?? 0));
  formData.append("lowStockLimit", String(data.lowStockLimit ?? 0));
  for (const key of PHARMACY_KEYS) {
    const v = data[key];
    if (v !== undefined && v !== null && v !== "") {
      formData.append(key, String(v));
    }
  }
}


export const getProducts = (params?: {
  search?: string;
  categoryId?: number | "";
  stockFilter?: string;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  schedule?: string;
  requiresPrescription?: string;
  dosageForm?: string;
  page?: number;
  limit?: number;
}) => {
  const { categoryId, ...rest } = params ?? {};
  const apiParams = {
    ...rest,
    ...(categoryId ? { category: String(categoryId) } : {}),
  };
  return api.get("/products", { params: apiParams });
};

export const getInventoryStats = () =>
  api.get<ApiEnvelope<InventoryStats>>("/products/stats");

export const createProduct = async (data: any, imageFile?: File) => {
  const formData = new FormData();
  appendProductForm(formData, data);
  if (imageFile) formData.append("image", imageFile);

  const response = await api.post("/products", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const updateProduct = async (id: number, data: any, image?: File) => {
  const formData = new FormData();
  appendProductForm(formData, data);
  if (image) formData.append("image", image);

  const response = await api.put(`/products/${id}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const deleteProduct = async (id: number) => {
  const response = await api.delete(`/products/${id}`);
  return response.data;
};

/**
 * Manual stock correction: expiry write-off, damage, theft, or the difference
 * found during a physical count. Stock could only ever move through a purchase
 * or sale before this existed, so a shopkeeper had no way to close the gap
 * between the shelf and the system at month end.
 */
export const ADJUSTMENT_REASONS = [
  { value: "expired", label: "Expired — write off" },
  { value: "damage", label: "Damaged / leaked" },
  { value: "theft", label: "Missing / stolen" },
  { value: "count-correction", label: "Physical count correction" },
  { value: "opening-stock", label: "Opening stock" },
  { value: "other", label: "Other" },
] as const;

export type AdjustmentReason =
  | "expired"
  | "damage"
  | "theft"
  | "count-correction"
  | "opening-stock"
  | "other";

export type AdjustStockInput = {
  productId: number;
  batchId?: number;
  mode: "add" | "remove" | "set";
  quantity: number;
  reason: AdjustmentReason;
  note?: string;
};

export const adjustStock = async (data: AdjustStockInput) => {
  const response = await api.post("/stock-movements/adjust", data);
  return response.data;
};

export type ReorderItem = {
  id: number
  name: string
  genericName?: string | null
  strength?: string | null
  packSize?: number | null
  stock: number
  sellableStock: number
  lowStockLimit: number
  suggestedQty: number
  supplierName?: string | null
  lastPurchasePrice: number
  outOfStock: boolean
}

export const getReorderList = () =>
  api.get<{
    data: { items: ReorderItem[]; outOfStockCount: number; totalCount: number }
  }>("/products/reorder")

export type StockMovement = {
  id: number
  type: "in" | "out" | "adjust"
  quantity: number
  referenceType?: string | null
  referenceId?: number | null
  reason?: string | null
  note?: string | null
  createdAt: string
  product?: { id: number; name: string } | null
}

export const getStockMovements = (params?: {
  type?: "in" | "out" | "adjust"
  productId?: number
  search?: string
  page?: number
  limit?: number
}) => api.get("/stock-movements", { params });