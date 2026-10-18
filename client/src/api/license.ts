import { api } from "@/services/api-client";
import type { ApiEnvelope } from "@/types/pagination";

export type LicenseStatus = {
  mode: string;
  activated: boolean;
  trialDaysLeft: number | null;
  trialExpired: boolean;
  machineId: string;
};

export const getLicenseStatus = () =>
  api.get<ApiEnvelope<LicenseStatus>>("/license/status");

export const getMachineId = () =>
  api.get<ApiEnvelope<{ machineId: string }>>("/license/machine");

export const activateLicense = (key: string) =>
  api.post<ApiEnvelope<{ message?: string }>>("/license/activate", { key });

export const downloadBackup = () =>
  api.get("/backup/download", { responseType: "blob" });

export const restoreBackup = (file: File) => {
  const form = new FormData();
  form.append("dbfile", file);
  return api.post("/backup/restore", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};
