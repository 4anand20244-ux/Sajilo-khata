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
import { Purchase, PurchaseItem } from "./entities";
import { StockMovement } from "../stock-movements/entities";
import { CreatePurchaseDto } from "./dto";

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
    // Atomic on both Postgres (online) and SQLite (offline .exe)
    return this.dataSource.transaction(async (m) => {
    const shopRepo = m.getRepository(Shop);
    const productRepo = m.getRepository(Product);
    const purchaseRepo = m.getRepository(Purchase);
    const purchaseItemRepo = m.getRepository(PurchaseItem);
    const stockMovementRepo = m.getRepository(StockMovement);
    const batchRepo = m.getRepository(MedicineBatch);

    const shop = await shopRepo.findOne({
      where: { id: shopId },
    });

    if (!shop) throw new NotFoundException("Shop not found");

    let subtotal = 0;
    const items: PurchaseItem[] = [];

    for (const item of dto.items) {
      const product = await productRepo.findOne({
        where: {
          id: item.productId,
          shop: { id: shopId },
        },
      });

      if (!product) {
        throw new NotFoundException(`Product ${item.productId} not found`);
      }

      const itemTotal = item.unitPrice * item.quantity;
      subtotal += itemTotal;
      const freeQty = (item as any).freeQty ?? 0;

      const purchaseItem = purchaseItemRepo.create({
        product: { id: product.id },
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: itemTotal,
        batchNo: (item as any).batchNo,
        mfgDate: (item as any).mfgDate,
        expiryDate: (item as any).expiryDate,
        freeQuantity: freeQty,
      });

      items.push(purchaseItem);

      // stock increase (paid qty + bonus/free qty — free adds stock, not cost)
      product.stock += item.quantity + freeQty;
      product.purchasePrice = item.unitPrice;
      await productRepo.save(product);

      // ── Pharmacy: track batch when batchNo supplied ──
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
          existing.quantity += batchQty;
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
        shop: { id: shopId },
        product: { id: product.id },
        type: "in",
        quantity: item.quantity,
      });
    }

    const discount = dto.discount ?? 0;
    const tax = dto.tax ?? 0;

    const totalAmount = subtotal - discount + tax;
    const paidAmount = dto.paidAmount ?? totalAmount;
    const dueAmount = totalAmount - paidAmount;

    const paymentStatus =
      dueAmount <= 0 ? "paid" : paidAmount > 0 ? "partial" : "due";

    const invoiceNumber = `PUR-${Date.now()}`;

    // ✅ IMPORTANT FIX: safe entity creation
    const purchase = purchaseRepo.create({
      shop: { id: shopId } as Shop,
      user: { id: userId } as any,

      invoiceNumber,
      totalAmount,
      paidAmount,
      dueAmount,

      paymentMethod: dto.paymentMethod,
      paymentStatus,

      supplierName: dto.supplierName,
      items,
    });

    return await purchaseRepo.save(purchase);
    });
  }

  // =========================
  // GET ALL
  // =========================
  async findAll(shopId: number) {
    return this.purchaseRepo.find({
      where: { shop: { id: shopId } },
      relations: {
        items: { product: true },
      },
      order: { createdAt: "DESC" },
    });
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

    for (const item of purchase.items) {
      const product = await this.productRepo.findOne({
        where: { id: item.product.id },
      });

      if (!product) continue;

      product.stock -= item.quantity;
      await this.productRepo.save(product);

      await this.stockMovementRepo.save({
        shop: { id: shopId },
        product: { id: product.id },
        type: "out",
        quantity: item.quantity,
      });
    }

    return this.purchaseRepo.remove(purchase);
  }
}