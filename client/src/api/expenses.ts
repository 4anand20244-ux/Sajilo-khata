// api/expenses.ts
import { api } from "@/services/api-client";
import type { PageMeta } from "@/types/pagination";

export type Expense = {
  id: number;
  title: string;
  amount: number;
  category?: string;
  note?: string;
  date: string;
};

/** Whole-shop totals for the metric cards (the list itself is paged). */
export type ExpenseStats = {
  count: number;
  total: number;
  largest: number;
};

export const expenseApi = {
  /** One server-side page of expenses, plus its paging meta. */
  getAll: async (params?: { page?: number; limit?: number }) => {
    const res = await api.get("/expenses", { params });
    return {
      data: (res.data.data ?? []) as Expense[],
      meta: res.data.meta as PageMeta | undefined,
    };
  },

  getStats: async (): Promise<ExpenseStats> => {
    const res = await api.get("/expenses/stats");
    return res.data.data as ExpenseStats;
  },

  create: async (payload: any) => {
    const res = await api.post("/expenses", payload);
    return res.data.data;
  },

  remove: async (id: number) => {
    const res = await api.delete(`/expenses/${id}`);
    return res.data.data;
  },
};