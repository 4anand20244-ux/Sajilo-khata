import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { MedicineBatch } from '../medicine-batches/entities';
import { Product } from '../products/entities';
import { Shop } from '../shops/entities';
import { StockMovement } from '../stock-movements/entities';
import { CreateSupplierReturnDto } from './dto';
import { SupplierReturn } from './entities';
import { paginateQuery, resolvePage } from '../common/pagination';

@Injectable()
export class SupplierReturnsService {
  constructor(
    @InjectRepository(SupplierReturn)
    private returnRepo: Repository<SupplierReturn>,
    @InjectRepository(Product)
    private productRepo: Repository<Product>,
    @InjectRepository(MedicineBatch)
    private batchRepo: Repository<MedicineBatch>,
    @InjectRepository(StockMovement)
    private stockMovementRepo: Repository<StockMovement>,

    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateSupplierReturnDto, shopId: number) {
    // Atomic on both Postgres (online) and SQLite (offline .exe)
    return this.dataSource.transaction(async (m) => {
    const productRepo = m.getRepository(Product);
    const batchRepo = m.getRepository(MedicineBatch);
    const stockMovementRepo = m.getRepository(StockMovement);
    const returnRepo = m.getRepository(SupplierReturn);

    const product = await productRepo.findOne({
      where: { id: dto.productId, shop: { id: shopId } },
    });
    if (!product) throw new NotFoundException('Medicine not found for this shop');

    let batch: MedicineBatch | null = null;
    if (dto.batchId) {
      batch = await batchRepo.findOne({
        where: { id: dto.batchId, shop: { id: shopId } },
      });
      if (!batch) throw new NotFoundException('Batch not found for this shop');
      if (batch.quantity < dto.quantity) {
        throw new BadRequestException(
          `Batch ${batch.batchNo} has only ${batch.quantity} pcs — cannot return ${dto.quantity}`,
        );
      }
      batch.quantity -= dto.quantity;
      await batchRepo.save(batch);
    }

    if (Number(product.stock) < dto.quantity) {
      throw new BadRequestException(
        `${product.name} has only ${product.stock} pcs in stock — cannot return ${dto.quantity}`,
      );
    }
    product.stock = Number(product.stock) - dto.quantity;
    await productRepo.save(product);

    await stockMovementRepo.save({
      shop: { id: shopId } as Shop,
      product: { id: product.id } as Product,
      type: 'out',
      quantity: dto.quantity,
      referenceType: 'supplier_return',
    });

    const amount = dto.amount ?? Number(product.purchasePrice) * dto.quantity;
    const ret = returnRepo.create({
      shop: { id: shopId } as Shop,
      product: { id: product.id } as Product,
      batch: batch ? ({ id: batch.id } as MedicineBatch) : null,
      supplierName: dto.supplierName ?? batch?.supplierName,
      batchNo: dto.batchNo ?? batch?.batchNo,
      quantity: dto.quantity,
      reason: dto.reason ?? 'expiry',
      amount,
      note: dto.note,
    } as any);
    return returnRepo.save(ret);
    });
  }

  findAll(
    shopId: number,
    opts: { page?: unknown; limit?: unknown } = {},
  ) {
    const resolved = resolvePage(opts.page, opts.limit);

    const qb = this.returnRepo
      .createQueryBuilder('ret')
      .leftJoinAndSelect('ret.product', 'product')
      .leftJoinAndSelect('ret.batch', 'batch')
      .where('ret.shop_id = :shopId', { shopId })
      .orderBy('ret.createdAt', 'DESC');

    return paginateQuery(qb, resolved);
  }

  async stats(shopId: number) {
    const rows = await this.returnRepo.find({ where: { shop: { id: shopId } } });
    const totalQty = rows.reduce((s, r) => s + Number(r.quantity), 0);
    const totalValue = rows.reduce((s, r) => s + Number(r.amount), 0);
    const byReason: Record<string, { qty: number; value: number }> = {};
    for (const r of rows) {
      const e = byReason[r.reason] ?? { qty: 0, value: 0 };
      e.qty += Number(r.quantity);
      e.value += Number(r.amount);
      byReason[r.reason] = e;
    }
    return { count: rows.length, totalQty, totalValue, byReason };
  }
}
