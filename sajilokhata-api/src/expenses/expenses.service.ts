import {
    Injectable,
    NotFoundException,
} from "@nestjs/common";

import { InjectRepository } from "@nestjs/typeorm";

import { Repository } from "typeorm";

import { Shop } from "../shops/entities/shop.entity";
import { User } from "../users/entities/user.entity";
import { Expense } from "./entities";

import { paginateQuery, resolvePage } from "../common/pagination";

import { CreateExpenseDto } from "./dto";

@Injectable()
export class ExpensesService {
    constructor(
        @InjectRepository(Expense)
        private expenseRepo: Repository<Expense>,

        @InjectRepository(Shop)
        private shopRepo: Repository<Shop>,
    ) { }

    // =====================================
    // CREATE EXPENSE
    // =====================================
    async create(
        dto: CreateExpenseDto,
        shopId: number,
    ) {

        const shop = await this.shopRepo.findOne({
            where: {
                id: shopId,
            },
        });

        if (!shop) {
            throw new NotFoundException(
                "Shop not found",
            );
        }

        const expense =
            this.expenseRepo.create({
                shop: {
                    id: shopId,
                } as Shop,
                title: dto.title,
                amount: dto.amount,
                category: dto.category,
                note: dto.note,
                date: dto.date ?? new Date().toISOString().split("T")[0],
            });
        return this.expenseRepo.save(expense);
    }

    // =====================================
    // GET ALL EXPENSES (paginated)
    // =====================================
    async findAll(
        shopId: number,
        page?: unknown,
        limit?: unknown,
    ) {
        const resolved = resolvePage(page, limit);

        const qb = this.expenseRepo
            .createQueryBuilder("expense")
            .where("expense.shop_id = :shopId", { shopId })
            .orderBy("expense.createdAt", "DESC");

        return paginateQuery(qb, resolved);
    }

    // =====================================
    // SUMMARY (metric cards)
    // =====================================
    /**
     * Totals across the whole shop. The page only receives one page of rows, so
     * these cards can no longer be summed on the client.
     */
    async stats(shopId: number) {
        const raw = await this.expenseRepo
            .createQueryBuilder("expense")
            .select("COUNT(expense.id)", "count")
            .addSelect("COALESCE(SUM(expense.amount), 0)", "total")
            .addSelect("COALESCE(MAX(expense.amount), 0)", "largest")
            .where("expense.shop_id = :shopId", { shopId })
            .getRawOne();

        return {
            count: Number(raw?.count ?? 0),
            total: Number(raw?.total ?? 0),
            largest: Number(raw?.largest ?? 0),
        };
    }

    // =====================================
    // GET SINGLE EXPENSE
    // =====================================
    async findOne(
        id: number,
        shopId: number,
    ) {
        const expense =
            await this.expenseRepo.findOne({
                where: {
                    id,

                    shop: {
                        id: shopId,
                    },
                },

               
            });

        if (!expense) {
            throw new NotFoundException(
                "Expense not found",
            );
        }

        return expense;
    }

    // =====================================
    // DELETE EXPENSE
    // =====================================
    async remove(
        id: number,
        shopId: number,
    ) {
        const expense =
            await this.findOne(id, shopId);

        return this.expenseRepo.remove(
            expense,
        );
    }
}