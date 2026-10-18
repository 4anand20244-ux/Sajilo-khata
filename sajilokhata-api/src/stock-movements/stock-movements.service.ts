import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import { DataSource, Repository } from "typeorm";

import { StockMovement } from "./entities";
import { CreateStockAdjustmentDto, GetStockMovementsDto } from "./dto";
import { MedicineBatch } from "../medicine-batches/entities";
import { Product } from "../products/entities";
import { paginateQuery, resolvePage } from "../common/pagination";

@Injectable()
export class StockMovementsService {
  constructor(
    @InjectRepository(StockMovement)
    private stockRepo: Repository<StockMovement>,
    private readonly dataSource: DataSource,
  ) { }

  // =========================
  // GET REPORT (paginated)
  // =========================
  async findAll(shopId: number, query: GetStockMovementsDto) {
    const resolved = resolvePage(query.page, query.limit);

    const qb = this.stockRepo
      .createQueryBuilder("sm")
      .leftJoinAndSelect("sm.product", "product")
      .leftJoinAndSelect("sm.shop", "shop")
      .where("shop.id = :shopId", { shopId });

    if (query.type) {
      qb.andWhere("sm.type = :type", { type: query.type });
    }

    if (query.productId) {
      qb.andWhere("product.id = :productId", {
        productId: query.productId,
      });
    }

    if (query.search) {
      qb.andWhere(
        `(
          LOWER(COALESCE(product.name, '')) LIKE LOWER(:q)
          OR LOWER(COALESCE(sm.reason, '')) LIKE LOWER(:q)
          OR LOWER(COALESCE(sm.note, '')) LIKE LOWER(:q)
        )`,
        { q: `%${query.search}%` },
      );
    }

    qb.orderBy("sm.createdAt", "DESC");

    return paginateQuery(qb, resolved);
  }

  // =========================
  // MANUAL ADJUSTMENT
  // =========================
  /**
   * Corrects stock by hand and records WHY, so the stock report explains the
   * difference between the system figure and the shelf count.
   * Runs in a transaction: product stock, batch quantity and the audit row
   * either all land or none do.
   */
  async adjust(shopId: number, userId: number | null, dto: CreateStockAdjustmentDto) {
    return this.dataSource.transaction(async (manager) => {
      const product = await manager.findOne(Product, {
        where: { id: dto.productId, shop: { id: shopId } },
        relations: ["shop"],
      });
      if (!product) throw new NotFoundException("Medicine not found in this shop");

      let batch: MedicineBatch | null = null;
      if (dto.batchId) {
        batch = await manager.findOne(MedicineBatch, {
          where: { id: dto.batchId, product: { id: dto.productId } },
        });
        if (!batch) throw new NotFoundException("Batch not found for this medicine");
      }

      // Current figure: batch quantity when a batch is named, else the product total.
      const current = batch ? Number(batch.quantity) : Number(product.stock);
      let delta: number;

      if (dto.mode === "set") {
        delta = dto.quantity - current;
      } else {
        delta = dto.mode === "add" ? dto.quantity : -dto.quantity;
      }

      if (delta === 0) {
        throw new BadRequestException(
          `Counted quantity already matches the system (${current})`,
        );
      }

      const target = current + delta;
      if (target < 0) {
        throw new BadRequestException(
          `Cannot remove ${Math.abs(delta)} — only ${current} in stock`,
        );
      }

      // Apply the delta to the product total and, when given, to the batch.
      product.stock = Number(product.stock) + delta;
      if (batch) batch.quantity = target;
      await manager.save(Product, product);
      if (batch) await manager.save(MedicineBatch, batch);

      const movement = manager.create(StockMovement, {
        shop: { id: shopId } as any,
        product: { id: product.id } as any,
        type: "adjust",
        quantity: delta,
        referenceType: "manual",
        reason: dto.reason,
        note: dto.note ?? null,
      } as Partial<StockMovement>);
      await manager.save(StockMovement, movement);

      return {
        productId: product.id,
        productName: product.name,
        batchId: batch?.id ?? null,
        batchNo: batch?.batchNo ?? null,
        previousQty: current,
        newQty: target,
        delta,
        stockAfter: Number(product.stock),
      };
    });
  }
}