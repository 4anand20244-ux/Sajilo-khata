import { Injectable } from "@nestjs/common";

import { InjectRepository } from "@nestjs/typeorm";

import { Repository } from "typeorm";

import { Sale } from "../sales/entities";
import { Purchase } from "../purchases/entities";
import { Expense } from "../expenses/entities";
import { Product } from "../products/entities";
import { MedicineBatch } from "../medicine-batches/entities";
import { KhataTransaction } from "../khata-transactions/entities";
import { sellableSummary, todayISO } from "../common/sellable-stock";

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Sale)
    private saleRepo: Repository<Sale>,

    @InjectRepository(Purchase)
    private purchaseRepo: Repository<Purchase>,

    @InjectRepository(Expense)
    private expenseRepo: Repository<Expense>,

    @InjectRepository(Product)
    private productRepo: Repository<Product>,

    @InjectRepository(MedicineBatch)
    private batchRepo: Repository<MedicineBatch>,

    @InjectRepository(KhataTransaction)
    private khataRepo: Repository<KhataTransaction>,
  ) {}

  // =====================================
  // MAIN DASHBOARD STATS
  // =====================================
  async getStats(shopId: number) {
    const sales = await this.saleRepo.find({
      where: {
        shop: {
          id: shopId,
        },
      },
      relations: {
        items: true,
      },
    });

    const purchases =
      await this.purchaseRepo.find({
        where: {
          shop: {
            id: shopId,
          },
        },
      });

    const expenses =
      await this.expenseRepo.find({
        where: {
          shop: {
            id: shopId,
          },
        },
      });

    const products =
      await this.productRepo.find({
        where: {
          shop: {
            id: shopId,
          },
        },
      });

    // =========================
    // TOTALS
    // =========================

    const totalSales = sales.reduce(
      (sum, sale) =>
        sum + Number(sale.totalAmount),
      0,
    );

    const totalPurchase =
      purchases.reduce(
        (sum, purchase) =>
          sum +
          Number(purchase.totalAmount),
        0,
      );

    const totalExpense =
      expenses.reduce(
        (sum, expense) =>
          sum + Number(expense.amount),
        0,
      );

    // =========================
    // PROFIT
    // =========================

    const grossProfit = sales.reduce(
      (sum, sale) =>
        sum +
        sale.items.reduce(
          (itemSum, item) =>
            itemSum +
            Number(item.profit),
          0,
        ),
      0,
    );

    const netProfit =
      grossProfit - totalExpense;

    // =========================
    // LOW STOCK
    // =========================

    const lowStockProducts =
      products.filter(
        (product) =>
          product.stock <=
          product.lowStockLimit,
      );

    // =========================
    // DUE AMOUNT
    // =========================

    const totalDue = sales.reduce(
      (sum, sale) =>
        sum + Number(sale.dueAmount),
      0,
    );

    return {
      totalSales,
      totalPurchase,
      totalExpense,

      grossProfit,
      netProfit,

      totalDue,

      totalProducts: products.length,

      lowStockCount:
        lowStockProducts.length,
    };
  }

  // =====================================
  // PHARMACY: EXPIRY ANALYTICS
  // =====================================
  async expiryAnalytics(shopId: number, days = 90) {
    const today = new Date().toISOString().split('T')[0];
    const limit = new Date();
    limit.setDate(limit.getDate() + days);
    const limitISO = limit.toISOString().split('T')[0];

    const near = await this.batchRepo
      .createQueryBuilder('b')
      .leftJoin('b.product', 'product')
      .select('COUNT(b.id)', 'count')
      .addSelect('COALESCE(SUM(b.quantity * COALESCE(b.purchasePrice, 0)), 0)', 'value')
      .where('b.shop_id = :shopId', { shopId })
      .andWhere('b.expiryDate >= :today AND b.expiryDate <= :limit AND b.quantity > 0', { today, limit: limitISO })
      .getRawOne();

    const expired = await this.batchRepo
      .createQueryBuilder('b')
      .select('COUNT(b.id)', 'count')
      .addSelect('COALESCE(SUM(b.quantity * COALESCE(b.purchasePrice, 0)), 0)', 'value')
      .where('b.shop_id = :shopId', { shopId })
      .andWhere('b.expiryDate < :today AND b.quantity > 0', { today })
      .getRawOne();

    const rows = await this.batchRepo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.product', 'product')
      .where('b.shop_id = :shopId', { shopId })
      .andWhere('b.expiryDate <= :limit AND b.quantity > 0', { limit: limitISO })
      .orderBy('b.expiryDate', 'ASC')
      .take(20)
      .getMany();

    return {
      nearExpiryCount: Number(near?.count ?? 0),
      nearExpiryValue: Number(near?.value ?? 0),
      expiredCount: Number(expired?.count ?? 0),
      expiredValue: Number(expired?.value ?? 0),
      items: rows.map((b) => ({
        batchId: b.id,
        batchNo: b.batchNo,
        expiryDate: b.expiryDate,
        quantity: b.quantity,
        productId: (b.product as any)?.id,
        productName: (b.product as any)?.name,
        expired: b.expiryDate != null && b.expiryDate < today,
      })),
    };
  }

  // =====================================
  // PHARMACY: CONTROLLED-DRUG REGISTER
  // Every narcotic sale line, newest first — for DDA inspection readiness.
  // =====================================
  async controlledRegister(shopId: number, limit = 100) {
    const sales = await this.saleRepo.find({
      where: { shop: { id: shopId } },
      relations: { items: { product: true }, customer: true, prescription: true },
      order: { createdAt: 'DESC' },
      take: 500,
    });
    const rows: any[] = [];
    for (const s of sales) {
      for (const item of s.items ?? []) {
        if ((item.product as any)?.isNarcotic) {
          rows.push({
            date: s.createdAt,
            invoiceNumber: s.invoiceNumber,
            medicine: item.product.name,
            quantity: item.quantity,
            batchNo: (item as any).batchNo ?? null,
            patient: s.customer?.name ?? 'Walk-in',
            doctor: (s.prescription as any)?.doctorName ?? null,
            prescriptionId: (s as any).prescription?.id ?? s.prescription?.id ?? null,
          });
          if (rows.length >= limit) return rows;
        }
      }
    }
    return rows;
  }

  // =====================================
  // PHARMACY: DOCTOR-WISE SALES
  // Which prescribers drive revenue (from linked prescriptions).
  // =====================================
  async doctorSales(shopId: number) {
    const sales = await this.saleRepo.find({
      where: { shop: { id: shopId } },
      relations: { prescription: true },
    });
    const map = new Map<string, { prescriptions: number; revenue: number }>();
    for (const s of sales) {
      const doc = (s.prescription as any)?.doctorName;
      if (!doc) continue;
      const e = map.get(doc) ?? { prescriptions: 0, revenue: 0 };
      e.prescriptions += 1;
      e.revenue += Number(s.totalAmount);
      map.set(doc, e);
    }
    return [...map.entries()]
      .map(([doctor, d]) => ({ doctor, ...d }))
      .sort((a, b) => b.revenue - a.revenue);
  }

  // =====================================
  // SALES CHART
  // =====================================
  async salesChart(shopId: number) {
    const sales = await this.saleRepo.find({
      where: {
        shop: {
          id: shopId,
        },
      },

      order: {
        createdAt: "ASC",
      },
    });

    const grouped: Record<
      string,
      number
    > = {};

    for (const sale of sales) {
      const date =
        sale.createdAt
          .toISOString()
          .split("T")[0];

      grouped[date] =
        (grouped[date] || 0) +
        Number(sale.totalAmount);
    }

    return Object.entries(grouped).map(
      ([date, amount]) => ({
        date,
        amount,
      }),
    );
  }

  // =====================================
  // TOP PRODUCTS (top 10 best selling products)
  // =====================================
  async topProducts(shopId: number) {
    const sales = await this.saleRepo.find({
      where: {
        shop: {
          id: shopId,
        },
      },

      relations: {
        items: {
          product: true,
        },
      },
    });

    const map = new Map();

    for (const sale of sales) {
      for (const item of sale.items) {
        const productId =
          item.product.id;

        if (!map.has(productId)) {
          map.set(productId, {
            product: item.product,
            quantity: 0,
          });
        }

        map.get(productId).quantity +=
          item.quantity;
      }
    }

    return [...map.values()]
      .sort(
        (a, b) =>
          b.quantity - a.quantity,
      )
      .slice(0, 10);
  }

  // =====================================
  // LOW STOCK PRODUCTS
  // =====================================
  async lowStock(shopId: number) {
    const products = await this.productRepo.find({
      where: {
        shop: {
          id: shopId,
        },
      },
    });
    // Compared against sellable stock — expired batches must not mask a stockout.
    const { quantity } = await sellableSummary(this.batchRepo, shopId, products);

    return products
      .filter((p) => (quantity.get(p.id) ?? 0) <= p.lowStockLimit)
      .map((p) => ({ ...p, sellableStock: quantity.get(p.id) ?? 0 }));
  }

  // =====================================
  // DUE ANALYTICS
  // =====================================
  async dueAnalytics(shopId: number) {
    const credits =
      await this.khataRepo.find({
        where: {
          shop: {
            id: shopId,
          },
        },

        relations: {
          customer: true,
        },
      });

    let totalCredit = 0;
    let totalPayment = 0;

    for (const tx of credits) {
      if (tx.type === "credit") {
        totalCredit += Number(
          tx.amount,
        );
      }

      if (tx.type === "payment") {
        totalPayment += Number(
          tx.amount,
        );
      }
    }

    return {
      totalCredit,
      totalPayment,

      remainingDue:
        totalCredit - totalPayment,
    };
  }

  // =====================================
  // RECENT TRANSACTIONS
  // =====================================
  async recentTransactions(shopId: number) {
    const sales = await this.saleRepo.find({
      where: { shop: { id: shopId } },
      relations: { customer: true },
      order: { createdAt: 'DESC' },
      take: 10,
    });

    return sales.map((s) => ({
      id: s.id,
      invoiceNumber: s.invoiceNumber,
      customer: s.customer?.name ?? 'Walk-in',
      amount: Number(s.totalAmount),
      paymentMethod: s.paymentMethod,
      paymentStatus: s.paymentStatus,
      createdAt: s.createdAt,
    }));
  }

  // =====================================
  // PAYMENT METHOD SPLIT
  // =====================================
  async paymentMethods(shopId: number) {
    const sales = await this.saleRepo.find({
      where: { shop: { id: shopId } },
    });

    const totals: Record<string, number> = {};
    for (const sale of sales) {
      const method = sale.paymentMethod;
      totals[method] = (totals[method] || 0) + Number(sale.totalAmount);
    }

    const grandTotal = Object.values(totals).reduce((s, v) => s + v, 0);

    return Object.entries(totals).map(([method, amount]) => ({
      method,
      amount,
      percentage: grandTotal > 0 ? Math.round((amount / grandTotal) * 100) : 0,
    }));
  }

  // =====================================
  // WEEKLY SALES
  // =====================================
  async weeklySales(shopId: number) {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const sales = await this.saleRepo.find({
      where: { shop: { id: shopId } },
      order: { createdAt: 'ASC' },
    });

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const grouped: Record<string, number> = {};

    for (const sale of sales) {
      const d = new Date(sale.createdAt);
      if (d >= weekAgo) {
        const label = days[d.getDay()];
        grouped[label] = (grouped[label] || 0) + Number(sale.totalAmount);
      }
    }

    return days.map((d) => ({ day: d, amount: grouped[d] || 0 }));
  }

  // =====================================
  // EXPENSE BREAKDOWN BY CATEGORY
  // =====================================
  async expenseBreakdown(shopId: number) {
    const expenses = await this.expenseRepo.find({
      where: { shop: { id: shopId } },
    });

    const grouped: Record<string, number> = {};
    for (const exp of expenses) {
      const cat = exp.category || 'Other';
      grouped[cat] = (grouped[cat] || 0) + Number(exp.amount);
    }

    return Object.entries(grouped)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }

  // =====================================
  // INVENTORY STATUS
  // =====================================
  async inventoryStatus(shopId: number) {
    const products = await this.productRepo.find({
      where: { shop: { id: shopId } },
    });
    const { quantity, value } = await sellableSummary(this.batchRepo, shopId, products);

    const totalProducts = products.length;
    const lowStockCount = products.filter(
      (p) => (quantity.get(p.id) ?? 0) <= p.lowStockLimit,
    ).length;

    let stockValue = 0;
    for (const p of products) stockValue += value.get(p.id) ?? 0;

    return {
      totalProducts,
      lowStockCount,
      stockValue,
    };
  }
}