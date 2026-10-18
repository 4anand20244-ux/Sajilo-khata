import { api } from "@/services/api-client";

export type Prescription = {
  id: number;
  doctorName?: string | null;
  imageUrl?: string | null;
  validTill?: string | null;
  status: string;
  note?: string | null;
  createdAt: string;
  customer?: { id: number; name: string; phone?: string } | null;
};

export const getPrescriptions = (params?: {
  customerId?: number;
  status?: string;
  page?: number;
  limit?: number;
}) => api.get("/prescriptions", { params });

export const getValidPrescriptions = (customerId?: number) =>
  api.get("/prescriptions/valid", {
    params: customerId ? { customerId } : {},
  });

export const createPrescription = async (
  data: {
    customerId?: number;
    doctorName?: string;
    validTill?: string;
    note?: string;
  },
  imageFile?: File
) => {
  const formData = new FormData();
  if (data.customerId) formData.append("customerId", String(data.customerId));
  if (data.doctorName) formData.append("doctorName", data.doctorName);
  if (data.validTill) formData.append("validTill", data.validTill);
  if (data.note) formData.append("note", data.note);
  if (imageFile) formData.append("image", imageFile);
  const res = await api.post("/prescriptions", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const setPrescriptionStatus = (id: number, status: string) =>
  api.patch(`/prescriptions/${id}/status`, { status });

export const deletePrescription = (id: number) =>
  api.delete(`/prescriptions/${id}`);
