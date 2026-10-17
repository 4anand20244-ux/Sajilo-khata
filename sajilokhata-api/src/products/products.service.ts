
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CategoriesService } from '../categories/categories.service';
import { ImageKitService } from '../imagekit/imagekit.service';
import { Shop } from '../shops/entities';
import { CreateProductDto, UpdateProductDto } from './dto';
import { Product } from './entities';
import { MedicineBatch } from '../medicine-batches/entities';
import {
  sellableStockSQL,
  sellableSummary,
  todayISO,
} from '../common/sellable-stock';
import { rankFuzzy } from '../common/fuzzy-search';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productRepo: Repository<Product>,
    @InjectRepository(Shop)
    private shopRepo: Repository<Shop>,
    @InjectRepository(MedicineBatch)
    private batchRepo: Repository<MedicineBatch>,
    private imageKitService: ImageKitService,
    private categoriesService: CategoriesService,
  ) { }

  private async validateCategoryId(categoryId: number | undefined, shopId: number) {
    if (!categoryId) return;
    try {
      await this.categoriesService.findOne(categoryId, shopId);
    } catch {
      throw new BadRequestException('Invalid category for this shop');
    }
  }

  async create(dto: CreateProductDto, shopId: number, file?: Express.Multer.File) {
    await this.validateCategoryId(dto.categoryId, shopId);
    let imageData: { url?: string; fileId?: string } = {};
    if (file) {
      imageData = await this.imageKitService.upload(file);
    }
    const product = this.productRepo.create({
      ...dto,
      shop: { id: shopId },
      category: dto.categoryId ? { id: dto.categoryId } as any : null,
      imageUrl: imageData.url,
      imageFileId: imageData.fileId,
    });
    return this.productRepo.save(product);
  }
  async findAll(
    shopId: number,
    filters: {
      page?: number;
      limit?: number;
      search?: string;
      category?: string;
      stockFilter?: string;
      sortBy?: string;
      sortOrder?: "ASC" | "DESC";
      schedule?: string;
      requiresPrescription?: string;
      dosageForm?: string;
    },
  ) {
    const page = Number(filters.page) || 1;
    const limit = Number(filters.limit) || 10;
    const sellable = sellableStockSQL("product");

    const qb = this.productRepo
      .createQueryBuilder("product")
      .leftJoinAndSelect("product.category", "category") // ← always
      .addSelect(`(${sellable})`, "sellableStock")
      .setParameter("sellableToday", todayISO())
      .where("product.shop_id = :shopId", { shopId });

    if (filters.search) {
      // Multi-word search: every word must appear somewhere on the row, but a
      // row only has to match it in ONE column. So "crocin 500" finds Crocin
      // 500mg (brand in one column, strength in another) where a single
      // concatenated LIKE missed it entirely — the counter case of a customer
      // asking for "amoxy 500".
      const raw = String(filters.search).trim();
      const terms = raw.split(/\s+/).filter(Boolean).slice(0, 6);
      if (terms.length > 0) {
        // Free-text columns match any substring.
        const openCols = [
          "name",
          "genericName",
          "brandName",
          "manufacturer",
          "strength",
          "rackLocation",
        ];
        // Closed-vocabulary columns only match on a word long enough to be a
        // deliberate choice. Without this, searching "ab" matched
        // dosageForm 'tablet' and dumped the entire shop in the list.
        const enumCols = ["dosageForm", "schedule"];

        const params: Record<string, string> = { exactBarcode: raw };
        const clauses = terms.map((term, i) => {
          params[`t${i}`] = `%${term.toLowerCase()}%`;
          const parts = openCols.map(
            (c) => `LOWER(COALESCE(product.${c}, '')) LIKE :t${i}`,
          );
          if (term.length >= 4) {
            for (const c of enumCols) {
              parts.push(`LOWER(COALESCE(product.${c}, '')) LIKE :t${i}`);
            }
          }
          return `(${parts.join(" OR ")})`;
        });
        // Barcode still matches exactly, on top of the term search.
        qb.andWhere(`(product.barcode = :exactBarcode OR ${clauses.join(" AND ")})`, params);
      }
    }

    if (filters.schedule) {
      qb.andWhere("product.schedule = :schedule", { schedule: filters.schedule });
    }

    if (filters.requiresPrescription === 'true' || filters.requiresPrescription === 'false') {
      qb.andWhere("product.requiresPrescription = :rx", { rx: filters.requiresPrescription === 'true' });
    }

    if (filters.dosageForm) {
      qb.andWhere("product.dosageForm = :dosageForm", { dosageForm: filters.dosageForm });
    }

    if (filters.category) {
      qb.andWhere("category.id = :categoryId", { categoryId: filters.category });
    }

    // Stock Filter
    if (filters.stockFilter === "low") {
      // Sellable stock only: expired stock must not hide a real stockout.
      qb.andWhere(
        `(${sellable}) <= product.lowStockLimit AND (${sellable}) > 0`,
        { sellableToday: todayISO() },
      );
    }

    if (filters.stockFilter === "out") {
      qb.andWhere(`(${sellable}) <= 0`, { sellableToday: todayISO() });
    }

    // Sorting
    const allowedSortFields = [
      "name",
      "purchasePrice",
      "sellingPrice",
      "stock",
      "createdAt",
    ];

    const sortBy = allowedSortFields.includes(
      filters.sortBy || "",
    )
      ? filters.sortBy
      : "createdAt";

    const sortOrder =
      filters.sortOrder === "ASC"
        ? "ASC"
        : "DESC";

    // "stock" sorts by what a customer could actually buy, matching the
    // low/out filters — product.stock still counts expired batches.
    const sortExpression =
      sortBy === "stock" ? `(${sellable})` : `product.${sortBy}`;

    // While searching, rank by relevance so the best match is first row in the
    // grid. Without this a search for "crocin" could show 500mg below 650mg,
    // and the counter helper bills the wrong strength.
    if (filters.search) {
      const term = String(filters.search).trim().toLowerCase();
      const rank = `CASE
        WHEN LOWER(COALESCE(product.name, '')) = :rankExact THEN 0
        WHEN LOWER(COALESCE(product.name, '')) LIKE :rankPrefix THEN 1
        WHEN LOWER(COALESCE(product.brandName, '')) = :rankExact THEN 2
        WHEN LOWER(COALESCE(product.genericName, '')) = :rankExact THEN 3
        WHEN LOWER(COALESCE(product.name, '')) LIKE :rankContains THEN 4
        ELSE 5
      END`;
      qb.setParameter("rankExact", term);
      qb.setParameter("rankPrefix", `${term}%`);
      qb.setParameter("rankContains", `%${term}%`);
      qb.orderBy(rank, "ASC");
    }

    qb.orderBy(sortExpression, sortOrder);

    // Pagination
    qb.skip((page - 1) * limit);
    qb.take(limit);

    const [products, total] =
      await qb.getManyAndCount();

    // Nothing matched and it wasn't a barcode: try to forgive a typo before
    // giving up. A helper typing "paracemidol" at the counter should still
    // land on Paracetamol instead of scrolling the whole list.
    if (filters.search && products.length === 0) {
      const fuzzy = await this.fuzzyFallback(String(filters.search).trim(), shopId);
      if (fuzzy.length > 0) {
        const rows = await this.productRepo.find({ where: { id: In(fuzzy) } });
        const byId = new Map(rows.map((r) => [r.id, r]));
        const ordered = fuzzy
          .map((id) => byId.get(id))
          .filter((p): p is Product => !!p);
        return {
          data: ordered,
          total: ordered.length,
          page: 1,
          limit,
          totalPages: 1,
          fuzzy: true,
        };
      }
    }

    return {
      data: products,
      total,
      page,
      limit,
      totalPages: Math.ceil(
        total / limit,
      ),
    };
  }

  /**
   * Rank the shop's products against a misspelled query. Only ever called when
   * the normal search came back empty.
   */
  private async fuzzyFallback(query: string, shopId: number): Promise<number[]> {
    try {
      const rows = await this.productRepo.find({
        where: { shop: { id: shopId } },
        select: [
          'id',
          'name',
          'genericName',
          'brandName',
          'manufacturer',
          'strength',
        ],
      });
      return rankFuzzy(query, rows as any);
    } catch {
      return [];
    }
  }


  // get stats
  async getStats(shopId: number) {
    const products = await this.productRepo.find({
      where: { shop: { id: shopId } },
      relations: ['category'],
    });

    const batches = await this.batchRepo.find({
      where: { shop: { id: shopId } },
    });
    const { quantity, value } = await sellableSummary(this.batchRepo, shopId, products);

    const total = products.length;
    // Counted against sellable stock, so an expired batch can never mask a
    // stockout or inflate the value of what is on the shelf.
    const lowStock = products.filter(
      (p) => (quantity.get(p.id) ?? 0) <= p.lowStockLimit,
    ).length;
    const categories = new Set(
      products.map(p => p.category?.id),
    ).size;

    let stockValue = 0;
    for (const p of products) stockValue += value.get(p.id) ?? 0;

    const rxCount = products.filter((p) => p.requiresPrescription).length;
    const today = todayISO();
    const soon = new Date();
    soon.setDate(soon.getDate() + 90);
    const soonISO = soon.toISOString().split('T')[0];
    const expiringSoon = batches.filter(
      (b) =>
        Number(b.quantity) > 0 &&
        b.expiryDate &&
        b.expiryDate >= today &&
        b.expiryDate <= soonISO,
    ).length;

    return {
      total,
      lowStock,
      expiringSoon,
      categories,
      stockValue,
      rxCount,
      otcCount: total - rxCount,
    };
  }

  /**
 * What to reorder, how much, and who sold it to us last.
 *
 * Uses sellable stock, so a medicine sitting entirely in an expired batch is
 * flagged instead of looking healthy. Suggested quantity tops the shelf up to
 * twice the shop's own alert level.
 */
async reorderList(shopId: number) {
    const products = await this.productRepo.find({ where: { shop: { id: shopId } } });
    const { quantity } = await sellableSummary(this.batchRepo, shopId, products);

    const batchInfo = await this.batchRepo
      .createQueryBuilder('b')
      .leftJoin('b.product', 'p')
      .select('b.product_id', 'productId')
      .addSelect('b.supplierName', 'supplierName')
      .addSelect('b.purchasePrice', 'purchasePrice')
      .addSelect('b.expiryDate', 'expiryDate')
      .addSelect('b.quantity', 'quantity')
      .addSelect('p.name', 'productName')
      .where('b.shop_id = :shopId', { shopId })
      .orderBy('b.expiryDate', 'ASC')
      .getRawMany();

    // Newest usable batch per product gives the supplier we last bought from.
    const lastGood = new Map<number, { supplier?: string; price?: number }>();
    for (const row of batchInfo) {
      const pid = Number(row.productId);
      if (Number(row.quantity) <= 0) continue;
      if (row.expiryDate && row.expiryDate < todayISO()) continue;
      lastGood.set(pid, {
        supplier: row.supplierName ?? undefined,
        price:
          row.purchasePrice === null || row.purchasePrice === undefined
            ? undefined
            : Number(row.purchasePrice),
      });
    }

    const rows = products
      .map((p) => {
        const sellable = quantity.get(p.id) ?? 0;
        if (sellable > p.lowStockLimit) return null;
        const target = p.lowStockLimit * 2;
        const info = lastGood.get(p.id);
        return {
          id: p.id,
          name: p.name,
          genericName: p.genericName,
          strength: p.strength,
          packSize: p.packSize,
          stock: Number(p.stock),
          sellableStock: sellable,
          lowStockLimit: p.lowStockLimit,
          suggestedQty: Math.max(0, target - sellable),
          supplierName: info?.supplier ?? null,
          lastPurchasePrice: info?.price ?? Number(p.purchasePrice),
          outOfStock: sellable <= 0,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    // Deeper shortfalls first — those are the ones that empty the shelf today.
    rows.sort((a, b) => {
      if (a.outOfStock !== b.outOfStock) return a.outOfStock ? -1 : 1;
      return a.sellableStock - b.sellableStock;
    });

    return {
      items: rows,
      outOfStockCount: rows.filter((r) => r.outOfStock).length,
      totalCount: rows.length,
    };
  }

  async findOne(id: number, shopId: number) {
    const product = await this.productRepo.findOne({
      where: { id, shop: { id: shopId } },
      relations: ['category'],
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async update(id: number, dto: UpdateProductDto, shopId: number, file?: Express.Multer.File) {
    const product = await this.findOne(id, shopId);

    if (dto.categoryId !== undefined) {
      await this.validateCategoryId(dto.categoryId, shopId);
    }

    if (file) {
      if (product.imageFileId) {
        await this.imageKitService.deleteFile(product.imageFileId);
      }
      const imageData = await this.imageKitService.upload(file);
      product.imageUrl = imageData.url;
      product.imageFileId = imageData.fileId;
    }

    if (dto.categoryId !== undefined) {
      product.category = dto.categoryId
        ? ({ id: dto.categoryId } as any)
        : null;
    }

    const { categoryId, ...rest } = dto as any;
    Object.assign(product, rest);
    return this.productRepo.save(product);
  }

  async remove(id: number, shopId: number) {
    const product = await this.findOne(id, shopId);
    if (product.imageFileId) {
      await this.imageKitService.deleteFile(product.imageFileId);
    }
    return this.productRepo.remove(product);
  }

  async lowStock(shopId: number) {
    return this.productRepo
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .where('product.shop_id = :shopId', { shopId })
      .andWhere('product.stock <= product.lowStockLimit')
      .getMany();
  }


  async findByBarcode(barcode: string, shopId: number) {
    const product = await this.productRepo.findOne({
      where: {
        barcode,
        shop: {
          id: shopId,
        },
      },
    });
    return product
  }
}