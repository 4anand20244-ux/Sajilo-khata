
import {
    Injectable,
    NotFoundException,
} from "@nestjs/common";

import { InjectRepository } from "@nestjs/typeorm";

import { Repository } from "typeorm";

import { Customer } from "./entities/customer.entity";

import { paginateQuery, resolvePage } from "../common/pagination";

import {
    CreateCustomerDto,
    UpdateCustomerDto,
} from "./dto";

@Injectable()
export class CustomersService {
    constructor(
        @InjectRepository(Customer)
        private customerRepo: Repository<Customer>,
    ) { }

    // CREATE CUSTOMER
    async create(
        dto: CreateCustomerDto,
        shopId: number,
    ) {
        const customer =
            this.customerRepo.create({
                ...dto,

                shop: {
                    id: shopId,
                },
            });

        return this.customerRepo.save(customer);
    }

    // GET ALL CUSTOMERS (paginated; search runs in the DB)
    async findAll(
        shopId: number,
        search?: string,
        page?: unknown,
        limit?: unknown,
    ) {
        const resolved = resolvePage(page, limit);

        const qb = this.customerRepo
            .createQueryBuilder("customer")
            .where("customer.shop_id = :shopId", { shopId });

        if (search) {
            qb.andWhere(
                `(
                    LOWER(customer.name) LIKE LOWER(:search)
                    OR customer.phone LIKE :search
                    OR LOWER(customer.address) LIKE LOWER(:search)
                )`,
                { search: `%${search}%` },
            );
        }

        qb.orderBy("customer.createdAt", "DESC");

        return paginateQuery(qb, resolved);
    }

    // GET SINGLE CUSTOMER
    async findOne(
        id: number,
        shopId: number,
    ) {
        const customer =
            await this.customerRepo.findOne({
                where: {
                    id,

                    shop: {
                        id: shopId,
                    },
                },

                relations: {
                    sales: true,
                    khataTransactions: true,
                },
            });

        if (!customer) {
            throw new NotFoundException(
                "Customer not found",
            );
        }

        return customer;
    }

    // UPDATE CUSTOMER
    async update(
        id: number,
        dto: UpdateCustomerDto,
        shopId: number,
    ) {
        const customer = await this.findOne(
            id,
            shopId,
        );

        Object.assign(customer, dto);

        return this.customerRepo.save(customer);
    }

    // DELETE CUSTOMER
    async remove(
        id: number,
        shopId: number,
    ) {
        const customer = await this.findOne(
            id,
            shopId,
        );

        return this.customerRepo.remove(customer);
    }
}