import {
    BadRequestException,
    Injectable,
    Logger,
    NotFoundException,
} from "@nestjs/common";

import { InjectDataSource, InjectRepository } from "@nestjs/typeorm";
import { Brackets, DataSource, Repository } from "typeorm";
import { Customer } from "../customers/entities";
import { KhataTransaction } from "../khata-transactions/entities";
import { MedicineBatch } from "../medicine-batches/entities";
import { Prescription } from "../prescriptions/entities";
import { Product } from "../products/entities";
import { Shop } from "../shops/entities";
import { StockMovement } from "../stock-movements/entities";
import { User } from "../users/entities";
import { CreateSaleDto, FindSalesDto } from "./dto";
import { Sale, SaleItem } from "./entities";
import { AuditLogService } from "../audit-log/audit-log.service";

@Injectable()
export class SalesService {
    private readonly logger = new Logger(SalesService.name);

    constructor(
        @InjectRepository(Sale)
        private saleRepo: Repository<Sale>,

        @InjectRepository(Product)
        private productRepo: Repository<Product>,

        @InjectRepository(Customer)
        private customerRepo: Repository<Customer>,

        @InjectRepository(Shop)
        private shopRepo: Repository<Shop>,

        @InjectRepository(SaleItem)
        private saleItemRepo: Repository<SaleItem>,

        @InjectRepository(StockMovement)
        private stockMovementRepo: Repository<StockMovement>,

        @InjectRepository(KhataTransaction)
        private khataRepo: Repository<KhataTransaction>,

        @InjectRepository(MedicineBatch)
        private batchRepo: Repository<MedicineBatch>,

        @InjectRepository(Prescription)
        private rxRepo: Repository<Prescription>,

        private readonly auditLogService: AuditLogService,

        @InjectDataSource()
        private readonly dataSource: DataSource,
    ) { }

    // =========================
    // CREATE SALE
    // =========================
    async create(dto: CreateSaleDto, shopId: number, userId: number) {
        // Atomic on both Postgres (online) and SQLite (offline .exe)
        return this.dataSource.transaction(async (m) => {
        const shopRepo = m.getRepository(Shop);
        const productRepo = m.getRepository(Product);
        const customerRepo = m.getRepository(Customer);
        const saleRepo = m.getRepository(Sale);
        const saleItemRepo = m.getRepository(SaleItem);
        const stockMovementRepo = m.getRepository(StockMovement);
        const khataRepo = m.getRepository(KhataTransaction);
        const batchRepo = m.getRepository(MedicineBatch);
        const rxRepo = m.getRepository(Prescription);

        const shop = await shopRepo.findOne({
            where: { id: shopId },
        });

        if (!shop) throw new NotFoundException("Shop not found");

        let customer: Customer | null = null;

        if (dto.customerId) {
            const found = await customerRepo.findOne({
                where: {
                    id: dto.customerId,
                    shop: { id: shopId },
                },
            });

            if (!found) throw new NotFoundException("Customer not found");

            customer = found;
        }

        // ── Pharmacy: validate prescription (if supplied) ──
        let prescription: Prescription | null = null;
        if (dto.prescriptionId) {
            prescription = await rxRepo.findOne({
                where: { id: dto.prescriptionId, shop: { id: shopId } },
            });
            if (!prescription) throw new NotFoundException("Prescription not found for this shop");
            if (prescription.status !== 'active') {
                throw new BadRequestException("This prescription is no longer active");
            }
            if (prescription.validTill && prescription.validTill < new Date().toISOString().split('T')[0]) {
                throw new BadRequestException("This prescription has expired");
            }
        }

        let subtotal = 0;
        const saleItems: SaleItem[] = [];

        // ── Pharmacy: Rx medicines legally require a prescription (DDA) ──
        for (const item of dto.items) {
            const p = await productRepo.findOne({
                where: { id: item.productId, shop: { id: shopId } },
                select: { id: true, requiresPrescription: true, schedule: true, name: true } as any,
            });
            if (p && (p.requiresPrescription || (p as any).schedule === 'Rx')) {
                if (!prescription) {
                    throw new BadRequestException(
                        `${p.name} is a prescription (Rx) medicine. Please attach a valid prescription to complete this sale.`,
                    );
                }
                break;
            }
        }

        for (const item of dto.items) {
            const product = await productRepo.findOne({
                where: {
                    id: item.productId,
                    shop: { id: shopId },
                },
            });

            if (!product) {
                throw new NotFoundException(
                    `Product ${item.productId} not found`,
                );
            }

            if ((item as any).batchNo) {
                // Explicit batch requested from POS — validate it has stock and is not expired.
                const today = new Date().toISOString().split('T')[0];
                const batch = await batchRepo.findOne({
                    where: {
                        product: { id: product.id },
                        shop: { id: shopId },
                        batchNo: (item as any).batchNo,
                    },
                });
                if (!batch) {
                    throw new NotFoundException(
                        `Batch ${(item as any).batchNo} not found for ${product.name}`,
                    );
                }
                if (batch.expiryDate && batch.expiryDate < today) {
                    throw new BadRequestException(
                        `${product.name} batch ${batch.batchNo} is expired (${batch.expiryDate}) and cannot be sold`,
                    );
                }
                if (batch.quantity < item.quantity) {
                    throw new BadRequestException(
                        `${product.name} batch ${batch.batchNo} has only ${batch.quantity} pcs in stock`,
                    );
                }
                batch.quantity -= item.quantity;
                await batchRepo.save(batch);

                const itemSubtotal = item.unitPrice * item.quantity;
                subtotal += itemSubtotal;
                const profit =
                    (item.unitPrice - Number(product.purchasePrice)) *
                    item.quantity;
                const saleItem = saleItemRepo.create({
                    product: { id: product.id } as Product,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    purchasePrice: product.purchasePrice,
                    subtotal: itemSubtotal,
                    profit,
                    batchNo: batch.batchNo,
                    expiryDate: batch.expiryDate,
                });
                saleItems.push(saleItem);

                product.stock -= item.quantity;
                await productRepo.save(product);

                await stockMovementRepo.save({
                    shop: { id: shopId } as Shop,
                    product: { id: product.id } as Product,
                    type: "out",
                    quantity: item.quantity,
                    referenceType: "sale",
                });
                continue;
            }

            // FEFO: consume oldest-expiring batches first (skip expired).
            // Only products that have NO batches at all fall back to product.stock.
            const today = new Date().toISOString().split('T')[0];
            const batches = await batchRepo.find({
                where: { product: { id: product.id }, shop: { id: shopId } },
                order: { expiryDate: 'ASC' },
            });
            const usable = batches.filter(
                (b) => b.quantity > 0 && (!b.expiryDate || b.expiryDate >= today),
            );
            const hasBatches = batches.length > 0;

            if (hasBatches) {
                // Product.stock is the SUM of its batches, so it includes
                // expired stock. Checking it alone let an all-expired item sell
                // with no batch on the bill — check the usable batches instead.
                const usableQty = usable.reduce((sum, b) => sum + Number(b.quantity), 0);
                if (usableQty < item.quantity) {
                    const expiredCount = batches
                        .filter((b) => b.quantity > 0 && b.expiryDate && b.expiryDate < today)
                        .reduce((sum, b) => sum + Number(b.quantity), 0);
                    throw new BadRequestException(
                        usableQty <= 0 && expiredCount > 0
                            ? `${product.name} has only expired stock (${expiredCount} pcs) — it cannot be sold`
                            : `${product.name} has only ${usableQty} unexpired pcs in stock`,
                    );
                }
                // Consume FEFO batches first, earliest expiry first.
                let remaining = item.quantity;
                let firstBatch: MedicineBatch | null = null;
                for (const b of usable) {
                    if (remaining <= 0) break;
                    if (!firstBatch) firstBatch = b;
                    const take = Math.min(b.quantity, remaining);
                    b.quantity -= take;
                    remaining -= take;
                    await batchRepo.save(b);
                }

                const itemSubtotal = item.unitPrice * item.quantity;
                subtotal += itemSubtotal;

                const profit =
                    (item.unitPrice - Number(product.purchasePrice)) *
                    item.quantity;

                const saleItem = saleItemRepo.create({
                    product: { id: product.id } as Product,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    purchasePrice: product.purchasePrice,
                    subtotal: itemSubtotal,
                    profit,
                    batchNo: firstBatch?.batchNo,
                    expiryDate: firstBatch?.expiryDate,
                });

                saleItems.push(saleItem);

                product.stock -= item.quantity;
                await productRepo.save(product);

                await stockMovementRepo.save({
                    shop: { id: shopId } as Shop,
                    product: { id: product.id } as Product,
                    type: "out",
                    quantity: item.quantity,
                    referenceType: "sale",
                });
                continue;
            }

            // Legacy product without batches — fall back to product.stock.
            if (product.stock < item.quantity) {
                throw new BadRequestException(
                    `${product.name} stock is insufficient`,
                );
            }

            const itemSubtotal = item.unitPrice * item.quantity;
            subtotal += itemSubtotal;

            const profit =
                (item.unitPrice - Number(product.purchasePrice)) *
                item.quantity;

            const saleItem = saleItemRepo.create({
                product: { id: product.id } as Product,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                purchasePrice: product.purchasePrice,
                subtotal: itemSubtotal,
                profit,
            });

            saleItems.push(saleItem);

            product.stock -= item.quantity;
            await productRepo.save(product);

            await stockMovementRepo.save({
                shop: { id: shopId } as Shop,
                product: { id: product.id } as Product,
                type: "out",
                quantity: item.quantity,
                referenceType: "sale",
            });
        }

        const discount = dto.discount ?? 0;
        const tax = dto.tax ?? 0;

        const totalAmount = subtotal - discount + tax;
        const paidAmount = dto.paidAmount ?? totalAmount;
        const dueAmount = totalAmount - paidAmount;

        const paymentStatus =
            dueAmount <= 0
                ? "paid"
                : paidAmount > 0
                    ? "partial"
                    : "due";

        const invoiceNumber = `INV-${Date.now()}`;

        const sale = saleRepo.create({
            shop: { id: shopId } as Shop,
            user: { id: userId } as User,

            customer: customer
                ? ({ id: customer.id } as Customer)
                : undefined,

            prescription: prescription
                ? ({ id: prescription.id } as Prescription)
                : undefined,

            invoiceNumber,
            subtotal,
            discount,
            tax,
            totalAmount,
            paidAmount,
            dueAmount,
            paymentMethod: dto.paymentMethod,
            paymentStatus,
            note: dto.note,

            items: saleItems,
        });

        const savedSale = await saleRepo.save(sale);

        if (customer && dueAmount > 0) {
            await khataRepo.save({
                shop: { id: shopId } as Shop,
                customer: { id: customer.id } as Customer,
                type: "credit",
                amount: dueAmount,
                note: `Due from invoice ${invoiceNumber}`,
                sale: { id: savedSale.id } as Sale,
            });
        }

        this.auditLogService.log({
            shopId,
            userId,
            action: 'CREATE',
            entityType: 'Sale',
            entityId: savedSale.id,
            description: `Created sale ${invoiceNumber} for Rs. ${totalAmount} (${paymentStatus})${customer ? ` - Customer: ${customer.name}` : ''}`,
            newValues: {
                invoiceNumber,
                totalAmount,
                paidAmount,
                dueAmount,
                paymentMethod: dto.paymentMethod,
                paymentStatus,
                itemCount: saleItems.length,
                customerName: customer?.name,
            },
        }).catch((err) => this.logger.error('Audit log failed', err));

        return savedSale;
        });
    }

    // =========================
    // Helper: resolve date range
    // =========================
    private resolveDateRange(query: FindSalesDto): { from?: Date; to?: Date } {
        const now = new Date();

        if (query.range) {
            const startOfToday = new Date(now);
            startOfToday.setHours(0, 0, 0, 0);

            switch (query.range) {
                case 'today': {
                    const end = new Date(startOfToday);
                    end.setHours(23, 59, 59, 999);
                    return { from: startOfToday, to: end };
                }
                case 'yesterday': {
                    const start = new Date(startOfToday);
                    start.setDate(start.getDate() - 1);
                    const end = new Date(start);
                    end.setHours(23, 59, 59, 999);
                    return { from: start, to: end };
                }
                case 'week': {
                    const start = new Date(startOfToday);
                    start.setDate(start.getDate() - 6); // last 7 days incl. today
                    const end = new Date(now);
                    end.setHours(23, 59, 59, 999);
                    return { from: start, to: end };
                }
                case 'month': {
                    const start = new Date(startOfToday);
                    start.setDate(start.getDate() - 29); // last 30 days incl. today
                    const end = new Date(now);
                    end.setHours(23, 59, 59, 999);
                    return { from: start, to: end };
                }
            }
        }

        let from: Date | undefined;
        let to: Date | undefined;

        if (query.fromDate) {
            from = new Date(query.fromDate);
            from.setHours(0, 0, 0, 0);
        }

        if (query.toDate) {
            to = new Date(query.toDate);
            to.setHours(23, 59, 59, 999);
        }

        return { from, to };
    }

    // =========================
    // GET ALL SALES (filtered + paginated)
    // =========================
    async findAll(shopId: number, query: FindSalesDto) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 20;

        const qb = this.saleRepo
            .createQueryBuilder('sale')
            .leftJoinAndSelect('sale.customer', 'customer')
            .leftJoinAndSelect('sale.prescription', 'prescription')
            .leftJoinAndSelect('sale.items', 'items')
            .leftJoinAndSelect('items.product', 'product')
            .where('sale.shop_id = :shopId', { shopId })
        const { from, to } = this.resolveDateRange(query);

        if (from) {
            qb.andWhere('sale.createdAt >= :from', { from });
        }
        if (to) {
            qb.andWhere('sale.createdAt <= :to', { to });
        }

        if (query.paymentMethod) {
            qb.andWhere('sale.paymentMethod = :paymentMethod', {
                paymentMethod: query.paymentMethod,
            });
        }

        if (query.paymentStatus) {
            qb.andWhere('sale.paymentStatus = :paymentStatus', {
                paymentStatus: query.paymentStatus,
            });
        }

        if (query.search) {
            qb.andWhere(
                new Brackets((sub) => {
                    sub
                        .where('LOWER(sale.invoiceNumber) LIKE LOWER(:search)', {
                            search: `%${query.search}%`,
                        })
                        .orWhere('LOWER(customer.name) LIKE LOWER(:search)', {
                            search: `%${query.search}%`,
                        })
                        .orWhere('LOWER(customer.phone) LIKE LOWER(:search)', {
                            search: `%${query.search}%`,
                        });
                }),
            );
        }

        qb.orderBy('sale.createdAt', 'DESC');
        qb.skip((page - 1) * limit).take(limit);

        const [data, total] = await qb.getManyAndCount();
        return {
            data,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }

    // =========================
    // GET SALES SUMMARY (stats cards)
    // =========================
    async getSummary(shopId: number, query: FindSalesDto) {
        const qb = this.saleRepo
            .createQueryBuilder('sale')
            .leftJoin('sale.customer', 'customer')
            .where('sale.shop_id = :shopId', { shopId })

        const { from, to } = this.resolveDateRange(query);

        if (from) qb.andWhere('sale.createdAt >= :from', { from });
        if (to) qb.andWhere('sale.createdAt <= :to', { to });

        if (query.search) {
            qb.andWhere(
                new Brackets((sub) => {
                    sub
                        .where('LOWER(sale.invoiceNumber) LIKE LOWER(:search)', {
                            search: `%${query.search}%`,
                        })
                        .orWhere('LOWER(customer.name) LIKE LOWER(:search)', {
                            search: `%${query.search}%`,
                        });
                }),
            );
        }

        const result = await qb
            .select('COUNT(sale.id)', 'totalBills')
            .addSelect('COALESCE(SUM(sale.totalAmount), 0)', 'totalSales')
            .addSelect('COALESCE(SUM(sale.paidAmount), 0)', 'totalPaid')
            .addSelect('COALESCE(SUM(sale.dueAmount), 0)', 'totalDue')
            .addSelect(
                `COALESCE(SUM(CASE WHEN sale.paymentMethod IN ('cash','qr','bank') THEN sale.paidAmount ELSE 0 END), 0)`,
                'cashReceived',
            )
            .addSelect(
                `COUNT(CASE WHEN sale.paymentStatus = 'due' THEN 1 END)`,
                'dueBillsCount',
            )
            .getRawOne();

        return {
            totalBills: Number(result.totalBills),
            totalSales: Number(result.totalSales),
            totalPaid: Number(result.totalPaid),
            totalDue: Number(result.totalDue),
            cashReceived: Number(result.cashReceived),
            dueBillsCount: Number(result.dueBillsCount),
        };
    }

    // =========================
    // GET SINGLE SALE
    // =========================
    async findOne(id: number, shopId: number) {
        const sale = await this.saleRepo.findOne({
            where: {
                id,
                shop: { id: shopId },
            },
            relations: {
                customer: true,
                prescription: true,
                items: { product: true },
            },
        });

        if (!sale) throw new NotFoundException("Sale not found");

        return sale;
    }

    // =========================
    // DELETE SALE (RESTORE STOCK)
    // =========================
    async remove(id: number, shopId: number) {
        return this.dataSource.transaction(async (m) => {
        const productRepo = m.getRepository(Product);
        const stockMovementRepo = m.getRepository(StockMovement);
        const khataRepo = m.getRepository(KhataTransaction);
        const saleRepo = m.getRepository(Sale);

        const sale = await this.findOne(id, shopId);

        // Deleting a credit sale removes its khata entry, but a patient's
        // payments are not linked to a sale — they would survive and leave the
        // customer showing a phantom credit ("the shop owes them"). Refuse
        // instead of corrupting the ledger.
        if (sale.customer?.id) {
          const payments = await khataRepo.count({
            where: { customer: { id: sale.customer.id }, type: 'payment' },
          });
          if (payments > 0) {
            throw new BadRequestException(
              `${sale.customer.name} has khata payments recorded. Reversing this bill would leave their balance wrong — remove the bill from the khata ledger first.`,
            );
          }
        }

        const oldValues = {
            invoiceNumber: sale.invoiceNumber,
            totalAmount: sale.totalAmount,
            paidAmount: sale.paidAmount,
            dueAmount: sale.dueAmount,
            paymentMethod: sale.paymentMethod,
            paymentStatus: sale.paymentStatus,
            itemCount: sale.items?.length,
            customerName: sale.customer?.name,
        };

        for (const item of sale.items) {
            const product = await productRepo.findOne({
                where: { id: item.product.id },
            });

            if (!product) continue;

            product.stock += item.quantity;
            await productRepo.save(product);

            await stockMovementRepo.save({
                shop: { id: shopId } as Shop,
                product: { id: product.id } as Product,
                type: "in",
                quantity: item.quantity,
                referenceType: "sale_delete",
            });
        }

        // Remove related khata credit entries tied to this sale, if any
        await khataRepo.delete({ sale: { id: sale.id } });

        await saleRepo.remove(sale);

        this.auditLogService.log({
            shopId,
            action: 'DELETE',
            entityType: 'Sale',
            entityId: id,
            description: `Deleted sale ${sale.invoiceNumber} (Rs. ${sale.totalAmount})`,
            oldValues,
        }).catch((err) => this.logger.error('Audit log failed', err));

        return { message: 'Sale deleted' };
        });
    }
}