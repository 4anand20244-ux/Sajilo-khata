import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource, InjectRepository } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";

import { Product } from "../products/entities";
import { MedicineBatch } from "../medicine-batches/entities";
import { Shop } from "../shops/entities";
import { Purchase, PurchaseItem, PurchaseStatus } from "./entities";
import { StockMovement } from "../stock-movements/entities";
import { CreatePurchaseDto } from "./dto";
import { paginateQuery, resolvePage } from "../common/pagination";

@Injectable()
export class PurchasesService {
  constructor(
    @InjectRepository(Purchase)
    private purchaseRepo: Repository<Purchase>,

    @InjectRepository(Product)
    private productRepo: Repository<Product>,

    @InjectRepository(Shop)
    private shopRepo: Repository<Shop>,

    @InjectRepository(PurchaseItem)
    private purchaseItemRepo: Repository<PurchaseItem>,

    @InjectRepository(StockMovement)
    private stockMovementRepo: Repository<StockMovement>,

    @InjectRepository(MedicineBatch)
    private batchRepo: Repository<MedicineBatch>,

    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  // =========================
  // CREATE PURCHASE
  // =========================
async create(dto: CreatePurchaseDto, shopId: number, userId: number) {
    // Atomic on both Postgres (online) and SQLite (offline .exe).
    // The purchase row is inserted explicitly and the lines are written with
    // their FK set, instead of relying on a `cascade: true` save — the cascade
    // path produced an empty UPDATE ("update values are not defined") and made
    // every single purchase fail with a 500.
    return this.dataSource.transaction(async (m) => {
      const shopRepo = m.getRepository(Shop);
      const productRepo = m.getRepository(Product);
      const purchaseRepo = m.getRepository(Purchase);
      const purchaseItemRepo = m.getRepository(PurchaseItem);
      const stockMovementRepo = m.getRepository(StockMovement);
      const batchRepo = m.getRepository(MedicineBatch);

      const shop = await shopRepo.findOne({ where: { id: shopId } });
      if (!shop) throw new NotFoundException('Shop not found');

      // Keep the distributor's own invoice number — the DDA expects the supplier
      // invoice to be retained, so we must not replace it with our own reference.
      const invoiceNumber = dto.invoiceNumber?.trim() || `PUR-${Date.now()}`;

      const already = await purchaseRepo.findOne({ where: { invoiceNumber } });
      if (already) {
        throw new BadRequestException(
          `Invoice ${invoiceNumber} has already been recorded`,
        );
      }

      let subtotal = 0;
      const lines: Array<{
        product: Product;
        quantity: number;
        unitPrice: number;
        subtotal: number;
        batchNo?: string;
        mfgDate?: string;
        expiryDate?: string;
        freeQty: number;
      }> = [];

      for (const item of dto.items) {
        const product = await productRepo.findOne({
          where: { id: item.productId, shop: { id: shopId } },
        });

        if (!product) {
          throw new NotFoundException(
            `Medicine ${item.productId} is not in this shop's list`,
          );
        }

        const itemTotal = item.unitPrice * item.quantity;
        subtotal += itemTotal;
        const freeQty = (item as any).freeQty ?? 0;

        lines.push({
          product,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: itemTotal,
          batchNo: (item as any).batchNo,
          mfgDate: (item as any).mfgDate,
          expiryDate: (item as any).expiryDate,
          freeQty,
        });

        // stock increase (paid qty + bonus/free qty — free adds stock, not cost)
        product.stock = Number(product.stock) + item.quantity + freeQty;
        product.purchasePrice = item.unitPrice;
        await productRepo.save(product);

        // ── Pharmacy: track batch so FEFO and expiry reporting work ──
        if ((item as any).batchNo) {
          const existing = await batchRepo.findOne({
            where: {
              product: { id: product.id },
              shop: { id: shopId },
              batchNo: (item as any).batchNo,
            },
          });
          const batchQty = item.quantity + freeQty;
          if (existing) {
            existing.quantity = Number(existing.quantity) + batchQty;
            if ((item as any).expiryDate) existing.expiryDate = (item as any).expiryDate;
            if ((item as any).mfgDate) existing.mfgDate = (item as any).mfgDate;
            await batchRepo.save(existing);
          } else {
            await batchRepo.save({
              shop: { id: shopId },
              product: { id: product.id },
              batchNo: (item as any).batchNo,
              mfgDate: (item as any).mfgDate,
              expiryDate: (item as any).expiryDate,
              quantity: batchQty,
              purchasePrice: item.unitPrice,
              sellingPrice: product.sellingPrice,
              supplierName: dto.supplierName,
            });
          }
        }

        await stockMovementRepo.save({
          shop: { id: shopId } as Shop,
          product: { id: product.id } as Product,
          type: 'in',
          quantity: item.quantity,
        });
      }

      const discount = dto.discount ?? 0;
      const tax = dto.tax ?? 0;

      const totalAmount = subtotal - discount + tax;
      const paidAmount = dto.paidAmount ?? totalAmount;
      const dueAmount = totalAmount - paidAmount;

      const paymentStatus: PurchaseStatus =
        dueAmount <= 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'due';

      const purchase = purchaseRepo.create({
        shop: { id: shopId } as Shop,
        user: userId ? ({ id: userId } as any) : undefined,
        invoiceNumber,
        totalAmount,
        paidAmount,
        dueAmount,
        paymentMethod: dto.paymentMethod,
        paymentStatus,
        supplierName: dto.supplierName,
      });
      const saved = await purchaseRepo.save(purchase);

      for (const line of lines) {
        await purchaseItemRepo.save(
          purchaseItemRepo.create({
            purchase: { id: saved.id } as Purchase,
            product: { id: line.product.id } as Product,
            quantity: line.quantity,
            // cost_price is NOT NULL in the schema but duplicates unit_price;
            // leaving it unset made every purchase fail with a 500.
            costPrice: line.unitPrice,
            unitPrice: line.unitPrice,
            subtotal: line.subtotal,
            batchNo: line.batchNo,
            mfgDate: line.mfgDate,
            expiryDate: line.expiryDate,
            freeQuantity: line.freeQty,
          }),
        );
      }

      return this.findOne(saved.id, shopId);
    });
  }

  // =========================
  // GET ALL (paginated)
  // =========================
  async findAll(
    shopId: number,
    opts: { search?: string; page?: unknown; limit?: unknown } = {},
  ) {
    const resolved = resolvePage(opts.page, opts.limit);

    const qb = this.purchaseRepo
      .createQueryBuilder("purchase")
      .leftJoinAndSelect("purchase.items", "items")
      .leftJoinAndSelect("items.product", "product")
      .where("purchase.shop_id = :shopId", { shopId });

    if (opts.search) {
      qb.andWhere(
        `(
          LOWER(COALESCE(purchase.supplier_name, '')) LIKE LOWER(:q)
          OR LOWER(purchase.invoice_number) LIKE LOWER(:q)
        )`,
        { q: `%${opts.search}%` },
      );
    }

    qb.orderBy("purchase.createdAt", "DESC");

    return paginateQuery(qb, resolved);
  }

  // =========================
  // SUMMARY (metric cards)
  // =========================
  async summary(shopId: number) {
    const raw = await this.purchaseRepo
      .createQueryBuilder("purchase")
      .select("COUNT(purchase.id)", "count")
      .addSelect("COALESCE(SUM(purchase.total_amount), 0)", "totalBilled")
      .addSelect("COALESCE(SUM(purchase.due_amount), 0)", "totalDue")
      .where("purchase.shop_id = :shopId", { shopId })
      .getRawOne();

    return {
      count: Number(raw?.count ?? 0),
      totalBilled: Number(raw?.totalBilled ?? 0),
      totalDue: Number(raw?.totalDue ?? 0),
    };
  }

  // =========================
  // GET ONE
  // =========================
  async findOne(id: number, shopId: number) {
    const purchase = await this.purchaseRepo.findOne({
      where: { id, shop: { id: shopId } },
      relations: {
        items: { product: true },
      },
    });

    if (!purchase) throw new NotFoundException("Purchase not found");

    return purchase;
  }

  // =========================
  // DELETE (REVERSE STOCK)
  // =========================
  async remove(id: number, shopId: number) {
    const purchase = await this.findOne(id, shopId);

    // Reverse inside a transaction: product stock AND the batch quantities must
    // both go back, otherwise the expiry page keeps reporting stock that this
    // deletion already removed.
    return this.dataSource.transaction(async (m) => {
      const productRepo = m.getRepository(Product);
      const batchRepo = m.getRepository(MedicineBatch);
      const stockMovementRepo = m.getRepository(StockMovement);
      const purchaseRepo = m.getRepository(Purchase);

      for (const item of purchase.items) {
        const product = await productRepo.findOne({
          where: { id: item.product.id },
        });

        if (!product) continue;

        const qty = Number(item.quantity) + Number(item.freeQuantity ?? 0);
        product.stock = Number(product.stock) - qty;
        await productRepo.save(product);

        // Free goods left the shelf with the rest, so give the batch back too.
        if (item.batchNo) {
          const batch = await batchRepo.findOne({
            where: {
              product: { id: product.id },
              shop: { id: shopId },
              batchNo: item.batchNo,
            },
          });
          if (batch) {
            batch.quantity = Math.max(0, Number(batch.quantity) - qty);
            await batchRepo.save(batch);
          }
        }

        await stockMovementRepo.save({
          shop: { id: shopId },
          product: { id: product.id },
          type: "out",
          quantity: item.quantity,
        });
      }

      return purchaseRepo.remove(purchase);
    });
  }
}