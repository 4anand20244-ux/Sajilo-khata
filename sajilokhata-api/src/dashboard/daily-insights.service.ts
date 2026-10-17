import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MedicineBatch } from '../medicine-batches/entities';
import { DashboardService } from './dashboard.service';

/**
 * Plain-language daily summary built from the shop's own numbers.
 * No model, no internet — just rules over sales, stock and expiry.
 */
@Injectable()
export class DailyInsightsService {
  constructor(
    private readonly dashboard: DashboardService,
    @InjectRepository(MedicineBatch)
    private readonly batchRepo: Repository<MedicineBatch>,
  ) {}

  async getInsights(shopId: number): Promise<{ insight: string }> {
    const [stats, top, low] = await Promise.all([
      this.dashboard.getStats(shopId),
      this.dashboard.topProducts(shopId),
      this.dashboard.lowStock(shopId),
    ]);

    const today = new Date().toISOString().split('T')[0];
    const limit = new Date();
    limit.setDate(limit.getDate() + 30);
    const expiring = await this.batchRepo
      .createQueryBuilder('b')
      .select('COUNT(b.id)', 'count')
      .where('b.shop_id = :shopId', { shopId })
      .andWhere('b.expiryDate >= :today AND b.expiryDate <= :limit AND b.quantity > 0', {
        today,
        limit: limit.toISOString().split('T')[0],
      })
      .getRawOne();

    const parts: string[] = [];
    parts.push(
      `Total sales Rs ${Number(stats.totalSales).toLocaleString()}, net profit Rs ${Number(stats.netProfit).toLocaleString()}.`,
    );
    if (top.length > 0) {
      parts.push(`Top seller: ${(top[0].product as any)?.name} (${top[0].quantity} pcs).`);
    }
    if (low.length > 0) {
      parts.push(`${low.length} medicine(s) low on stock — reorder soon.`);
    }
    const expCount = Number(expiring?.count ?? 0);
    if (expCount > 0) {
      parts.push(`${expCount} batch(es) expire within 30 days — check the Expiry page.`);
    }
    if (Number(stats.totalDue) > 0) {
      parts.push(`Outstanding dues Rs ${Number(stats.totalDue).toLocaleString()} — follow up with patients.`);
    }
    return { insight: parts.join(' ') };
  }
}
