import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, MoreThan, Repository } from 'typeorm';
import { Product } from '../products/entities';
import { Shop } from '../shops/entities';
import { CreateBatchDto } from './dto';
import { MedicineBatch } from './entities';
import { paginateQuery, resolvePage } from '../common/pagination';

function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

@Injectable()
export class MedicineBatchesService {
  constructor(
    @InjectRepository(MedicineBatch)
    private batchRepo: Repository<MedicineBatch>,
    @InjectRepository(Product)
    private productRepo: Repository<Product>,
  ) {}

  async create(dto: CreateBatchDto, shopId: number) {
    const product = await this.productRepo.findOne({
      where: { id: dto.productId, shop: { id: shopId } },
    });
    if (!product) throw new NotFoundException('Medicine not found for this shop');

    const batch = this.batchRepo.create({
      ...dto,
      shop: { id: shopId } as Shop,
      product: { id: product.id } as Product,
    });
    const saved = await this.batchRepo.save(batch);

    // Stock is additive: legacy (unbatched) stock is preserved,
    // new batch qty adds on top. FEFO sales decrement both together.
    product.stock = Number(product.stock ?? 0) + dto.quantity;
    await this.productRepo.save(product);
    return saved;
  }

  async findAll(
    shopId: number,
    opts: {
      productId?: number;
      expiringWithinDays?: number;
      expired?: boolean;
      search?: string;
      page?: unknown;
      limit?: unknown;
    } = {},
  ) {
    const resolved = resolvePage(opts.page, opts.limit);

    const qb = this.batchRepo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.product', 'product')
      .where('b.shop_id = :shopId', { shopId })
      .orderBy('b.expiryDate', 'ASC', 'NULLS LAST');

    if (opts.productId) qb.andWhere('b.product_id = :productId', { productId: opts.productId });
    if (opts.expired) qb.andWhere('b.expiryDate IS NOT NULL AND b.expiryDate < :today', { today: todayISO() });
    if (opts.expiringWithinDays !== undefined) {
      const limit = new Date();
      limit.setDate(limit.getDate() + opts.expiringWithinDays);
      qb.andWhere('b.expiryDate IS NOT NULL AND b.expiryDate >= :today AND b.expiryDate <= :limit', {
        today: todayISO(),
        limit: limit.toISOString().split('T')[0],
      });
    }
    if (opts.search) {
      qb.andWhere(
        `(
          LOWER(COALESCE(b.batchNo, '')) LIKE LOWER(:q)
          OR LOWER(COALESCE(product.name, '')) LIKE LOWER(:q)
          OR LOWER(COALESCE(b.supplierName, '')) LIKE LOWER(:q)
        )`,
        { q: `%${opts.search}%` },
      );
    }

    return paginateQuery(qb, resolved);
  }

  /** Batches expiring within `days` (default 90), still in stock. */
  nearExpiry(
    shopId: number,
    days = 90,
    opts: { search?: string; page?: unknown; limit?: unknown } = {},
  ) {
    return this.findAll(shopId, { ...opts, expiringWithinDays: days });
  }

  expired(
    shopId: number,
    opts: { search?: string; page?: unknown; limit?: unknown } = {},
  ) {
    return this.findAll(shopId, { ...opts, expired: true });
  }

  /** FEFO-ordered non-expired batches with stock for a product. */
  async fefoBatches(productId: number, shopId: number): Promise<MedicineBatch[]> {
    return this.batchRepo.find({
      where: [
        { product: { id: productId }, shop: { id: shopId }, quantity: MoreThan(0) },
      ],
      order: { expiryDate: 'ASC' },
    }).then((rows) =>
      // Filter out expired (NULL expiry = no expiry info, allowed).
      rows.filter((b) => !b.expiryDate || b.expiryDate >= todayISO()),
    );
  }

  async sumQuantity(productId: number, shopId: number): Promise<number> {
    const raw = await this.batchRepo
      .createQueryBuilder('b')
      .select('COALESCE(SUM(b.quantity), 0)', 'total')
      .where('b.product_id = :productId', { productId })
      .andWhere('b.shop_id = :shopId', { shopId })
      .getRawOne();
    return Number(raw?.total ?? 0);
  }

  async remove(id: number, shopId: number) {
    const batch = await this.batchRepo.findOne({
      where: { id, shop: { id: shopId } },
      relations: { product: true },
    });
    if (!batch) throw new NotFoundException('Batch not found');
    const productId = (batch.product as Product)?.id;
    const qty = batch.quantity;
    await this.batchRepo.remove(batch);
    if (productId) {
      const product = await this.productRepo.findOne({ where: { id: productId } });
      if (product) {
        // Additive stock model: removing a batch quarantines its qty.
        product.stock = Math.max(0, Number(product.stock ?? 0) - qty);
        await this.productRepo.save(product);
      }
    }
    return { message: 'Batch removed' };
  }

  async expiryStats(shopId: number, days = 90) {
    const today = todayISO();
    const limit = new Date();
    limit.setDate(limit.getDate() + days);
    const limitISO = limit.toISOString().split('T')[0];

    const near = await this.batchRepo
      .createQueryBuilder('b')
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

    return {
      nearExpiryCount: Number(near?.count ?? 0),
      nearExpiryValue: Number(near?.value ?? 0),
      expiredCount: Number(expired?.count ?? 0),
      expiredValue: Number(expired?.value ?? 0),
    };
  }
}
