import { api } from "@/services/api-client";

export type Product = {
  id: number;
  name: string;
  barcode: string;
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
  if (data.barcode) formData.append("barcode", data.barcode);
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
  api.get<InventoryStats>("/products/stats");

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