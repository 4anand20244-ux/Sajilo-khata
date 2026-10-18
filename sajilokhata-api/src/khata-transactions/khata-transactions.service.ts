import {
    Injectable,
    Logger,
    NotFoundException,
    BadRequestException,
} from "@nestjs/common";

import { InjectRepository } from "@nestjs/typeorm";

import { Repository } from "typeorm";

import { KhataTransaction } from "./entities";
import { Customer } from "../customers/entities";
import { Shop } from "../shops/entities";

import { CreatePaymentDto } from "./dto";
import { AuditLogService } from "../audit-log/audit-log.service";
import { buildPage, resolvePage } from "../common/pagination";

/**
 * Credit minus payments, aggregated per patient, as portable SQL (works on both
 * Postgres and the SQLite build).
 */
const KHATA_BALANCE_SQL = `COALESCE(SUM(CASE WHEN tx.type = 'credit' THEN tx.amount ELSE 0 END), 0) - COALESCE(SUM(CASE WHEN tx.type = 'payment' THEN tx.amount ELSE 0 END), 0)`;

@Injectable()
export class KhataTransactionsService {
    private readonly logger = new Logger(KhataTransactionsService.name);

    constructor(
        @InjectRepository(KhataTransaction)
        private khataRepo: Repository<KhataTransaction>,

        @InjectRepository(Customer)
        private customerRepo: Repository<Customer>,

        @InjectRepository(Shop)
        private shopRepo: Repository<Shop>,

        private readonly auditLogService: AuditLogService,
    ) { }

    // =====================================
    // CREATE PAYMENT
    // =====================================
    async createPayment(
        dto: CreatePaymentDto,
        shopId: number,
    ) {
        const customer =
            await this.customerRepo.findOne({
                where: {
                    id: dto.customerId,
                    shop: {
                        id: shopId,
                    },
                },
            });

        if (!customer) {
            throw new NotFoundException(
                "Customer not found",
            );
        }

        // =====================================
        // CHECK CURRENT DUE
        // =====================================
        const balance =
            await this.getCustomerBalance(
                dto.customerId,
                shopId,
            );

        if (dto.amount > balance.balance) {
            throw new BadRequestException(
                "Payment exceeds due amount",
            );
        }

        // =====================================
        // CREATE PAYMENT ENTRY
        // =====================================
        const payment = this.khataRepo.create({
            shop: {
                id: shopId,
            } as Shop,

            customer: {
                id: customer.id,
            } as Customer,

            type: "payment",

            amount: dto.amount,

            note: dto.note,
        });

        const saved = await this.khataRepo.save(payment);

        this.auditLogService.log({
            shopId,
            action: 'CREATE',
            entityType: 'Khata',
            entityId: saved.id,
            description: `Recorded payment of Rs. ${dto.amount} from ${customer.name}${dto.note ? ` - ${dto.note}` : ''}`,
            newValues: {
                customerName: customer.name,
                customerId: customer.id,
                amount: dto.amount,
                note: dto.note,
                balanceAfter: balance.balance - dto.amount,
            },
        }).catch((err) => this.logger.error('Audit log failed', err));

        return saved;
    }

    // =====================================
    // CUSTOMER LEDGER
    // =====================================
    async getCustomerLedger(
        customerId: number,
        shopId: number,
    ) {
        const customer =
            await this.customerRepo.findOne({
                where: {
                    id: customerId,
                    shop: {
                        id: shopId,
                    },
                },
            });

        if (!customer) {
            throw new NotFoundException(
                "Customer not found",
            );
        }

        const transactions =
            await this.khataRepo.find({
                where: {
                    customer: {
                        id: customerId,
                    },

                    shop: {
                        id: shopId,
                    },
                },

                relations: {
                    sale: true,
                },

                order: {
                    createdAt: "DESC",
                },
            });

        return transactions;
    }

    // =====================================
    // CUSTOMER BALANCE
    // =====================================
    async getCustomerBalance(
        customerId: number,
        shopId: number,
    ) {
        const transactions =
            await this.khataRepo.find({
                where: {
                    customer: {
                        id: customerId,
                    },

                    shop: {
                        id: shopId,
                    },
                },
            });

        let totalCredit = 0;
        let totalPayment = 0;

        for (const tx of transactions) {
            if (tx.type === "credit") {
                totalCredit += Number(tx.amount);
            }

            if (tx.type === "payment") {
                totalPayment += Number(tx.amount);
            }
        }

        return {
            totalCredit,
            totalPayment,

            balance:
                totalCredit - totalPayment,
        };
    }

    // =====================================
    // ALL KHATA CUSTOMERS (paginated)
    // =====================================
    /**
     * One row per patient who owes money, with their live balance.
     *
     * Aggregated in SQL: the previous version loaded every patient and then ran
     * a separate balance query per row (N+1), which made the whole table load
     * just to show ten rows. The HAVING clause keeps only positive balances, so
     * fully-paid patients do not appear (and do not inflate `total`).
     */
    private dueCustomersQb(shopId: number, search?: string) {
        const qb = this.customerRepo
            .createQueryBuilder("customer")
            .innerJoin("customer.khataTransactions", "tx")
            .where("customer.shop_id = :shopId", { shopId })
            .andWhere("tx.shop_id = :shopId", { shopId });

        if (search) {
            qb.andWhere(
                "(LOWER(customer.name) LIKE LOWER(:q) OR customer.phone LIKE :q)",
                { q: `%${search}%` },
            );
        }

        return qb
            .groupBy("customer.id")
            .having(`${KHATA_BALANCE_SQL} > 0`);
    }

    /** Every due patient's balance, one number per row — cheap enough to total. */
    private dueBalances(shopId: number, search?: string) {
        return this.dueCustomersQb(shopId, search)
            .select(KHATA_BALANCE_SQL, "balance")
            .getRawMany<{ balance: string | number }>();
    }

    async findAll(
        shopId: number,
        opts: { search?: string; page?: unknown; limit?: unknown } = {},
    ) {
        const resolved = resolvePage(opts.page, opts.limit);

        const rows = await this.dueCustomersQb(shopId, opts.search)
            .select("customer.id", "id")
            .addSelect("customer.name", "name")
            .addSelect("customer.phone", "phone")
            .addSelect("customer.address", "address")
            .addSelect("customer.created_at", "createdAt")
            .addSelect(KHATA_BALANCE_SQL, "balance")
            .orderBy("balance", "DESC")
            .offset(resolved.skip)
            .limit(resolved.limit)
            .getRawMany<{
                id: number;
                name: string;
                phone: string | null;
                address: string | null;
                createdAt: string;
                balance: string | number;
            }>();

        const total = (await this.dueBalances(shopId, opts.search)).length;

        const data = rows.map((r) => ({
            customer: {
                id: Number(r.id),
                name: r.name,
                phone: r.phone ?? undefined,
                address: r.address ?? undefined,
                createdAt: r.createdAt,
            },
            balance: Number(r.balance),
        }));

        return buildPage(data, total, resolved);
    }

    /** Cards on the Khata page: what is owed in total, across every patient. */
    async summary(shopId: number, search?: string) {
        const rows = await this.dueBalances(shopId, search);

        return {
            totalDue: rows.reduce((sum, r) => sum + Number(r.balance), 0),
            customers: rows.length,
        };
    }
}